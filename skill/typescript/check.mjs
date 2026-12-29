import {existsSync, readdirSync, readFileSync, statSync} from "node:fs";
import {createRequire} from "node:module";
import {join, relative} from "node:path";
import {pathToFileURL} from "node:url";

// ----------------------------------------------------------------------------------------
// 검사 기준
//
// default_line_width  `biome.json`에 `lineWidth`가 없을 때 Biome이 쓰는 줄 너비입니다.
// reason_line_limit   이유를 적은 `//`의 줄 수입니다.
// example_line_limit  `호출 → 결과` 예시의 줄 수입니다.
// wide_character      한글처럼 두 칸을 차지하는 글자입니다.
// box_name            상자 한 줄에서 설명 앞에 있는 이름입니다. 쉼표로 여럿을 적습니다.
// code_name           `Variant=Fill`이나 한글처럼 코드에 없는 이름은 찾지 않습니다.
// tool_comment        도구가 읽는 주석이라 줄 수를 세지 않습니다.
// ----------------------------------------------------------------------------------------
const fail_code = 1;
const default_line_width = 80;
const reason_line_limit = 2;
const example_line_limit = 4;
const line_width_setting = /"lineWidth":\s*(\d+)/;
const wide_character = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/g;
const simple_types = /^(?:Expression|Return|Throw|Continue|Break)Statement$/;
const block_types = new Set(["Program", "BlockStatement", "SwitchCase"]);
const exit_types = /^(?:Return|Throw|Continue|Break)Statement$/;
const skipped_folder = /^(?:node_modules|dist|build|coverage|\..+)$/;
const checked_file = /(?<!\.d)\.(?:ts|tsx|mts|cts)$/;
const type_declaration = /^TS(?:Interface|TypeAlias|Enum)Declaration$/;
const function_expression = /^(?:ArrowFunction|Function)Expression$/;
const box_edge = /^ -{20,}$/;
const box_name = /^ (\S.*?) {2,}\S/;
const code_name = /^[A-Za-z_$][\w$.-]*$/;
const tool_comment = /^\/|^\s*(?:@ts-|biome-|eslint-|@vite-|\[!code |#(?:end)?region)/;
const usage = "쓰는 법: node check.mjs <파일이나 폴더>";
const missing_parser = "oxc-parser가 없습니다. 검사할 프로젝트에 개발 의존성으로 설치합니다.";

// 검사할 프로젝트에 설치된 것을 먼저 찾아야 그 프로젝트의 문법 버전으로 읽습니다.
const findParser = async () => {
	for (const base of [join(process.cwd(), "package.json"), import.meta.url]) {
		try {
			return await import(pathToFileURL(createRequire(base).resolve("oxc-parser")).href);
		} catch {}
	}

	return undefined;
};

const readLineWidth = () => {
	const path = join(process.cwd(), "biome.json");
	const setting = existsSync(path) ? line_width_setting.exec(readFileSync(path, "utf8")) : null;

	return setting === null ? default_line_width : Number(setting[1]);
};

const isNode = (value) => value !== null && typeof value === "object";

const visitNodes = (node, visit) => {
	if (typeof node.type === "string") visit(node);

	for (const child of Object.values(node)) if (isNode(child)) visitNodes(child, visit);
};

const readPatternNames = (pattern) => {
	if (!isNode(pattern)) return [];
	if (pattern.type === "Identifier") return [pattern.name];
	if (pattern.type === "ObjectPattern") {
		return pattern.properties.flatMap((property) => readPatternNames(property.value ?? property.argument));
	}
	if (pattern.type === "ArrayPattern") return pattern.elements.flatMap(readPatternNames);

	return readPatternNames(pattern.left ?? pattern.argument);
};

const readBranches = (node, source, prefix = "") => {
	const branch = {head: `${prefix}${source.slice(node.start, node.consequent.start)}`, body: node.consequent};

	if (!isNode(node.alternate)) return [branch];
	if (node.alternate.type === "IfStatement") return [branch, ...readBranches(node.alternate, source, "else ")];

	return [branch, {head: "else ", body: node.alternate}];
};

// 안에 주석이 있으면 한 줄로 옮길 때 주석이 사라지므로 짧은 갈래로 보지 않습니다.
const isShortBranch = ({head, body}, {indent, source, lineWidth}) => {
	const statements = body.type === "BlockStatement" ? body.body : [body];
	if (statements.length !== 1 || !simple_types.test(statements[0].type)) return false;

	const text = source.slice(statements[0].start, statements[0].end);
	const inside = source
		.slice(body.start, body.end)
		.replace(text, "")
		.replace(/[{}\s]/g, "");
	const line = `${indent.replaceAll("\t", "  ")}${head}${text}`;

	return inside === "" && !line.includes("\n") && line.length + (line.match(wide_character)?.length ?? 0) <= lineWidth;
};

const isGuard = (node) => {
	if (node.type !== "IfStatement" || isNode(node.alternate)) return false;

	const last = node.consequent.type === "BlockStatement" ? node.consequent.body.at(-1) : node.consequent;

	return exit_types.test(last?.type);
};

const readBlankLines = (previous, next) => {
	if (isGuard(previous)) return isGuard(next) ? 0 : 1;
	if (previous.type !== "VariableDeclaration" || next.type !== "IfStatement") return undefined;

	const made = new Set(previous.declarations.flatMap((declaration) => readPatternNames(declaration.id)));
	let isRead = false;

	visitNodes(next.test, (node) => {
		if (node.type === "Identifier" && made.has(node.name)) isRead = true;
	});

	return isGuard(next) && isRead ? 0 : 1;
};

const readCommentRuns = (comments, source) => {
	const runs = [];

	for (const {type, value, start, end} of comments) {
		const isAlone = source.slice(source.lastIndexOf("\n", start - 1) + 1, start).trim() === "";
		if (type !== "Line" || !isAlone || tool_comment.test(value)) continue;

		const last = runs.at(-1);
		const isEdge = box_edge.test(value);
		const isNext = last !== undefined && /^\r?\n[^\S\n]*$/.test(source.slice(last.end, start));

		if (isNext && (last.isBox ? !last.isClosed : !isEdge)) {
			last.end = end;
			last.isClosed = isEdge;
			last.lines.push(value);
		} else {
			runs.push({isBox: isEdge, isClosed: false, start, end, lines: [value]});
		}
	}

	return runs;
};

const isTable = (statement) => {
	const declaration = statement.declaration ?? statement;
	if (type_declaration.test(declaration.type)) return true;
	if (declaration.type !== "VariableDeclaration" || declaration.kind !== "const") return false;

	return declaration.declarations.every(({init}) => {
		const made = init?.type === "CallExpression" ? init.arguments[0] : init;

		return !function_expression.test(made?.type);
	});
};

// 상자 아래에서 빈 줄 없이 이어진 문장까지가 상자가 설명하는 코드입니다.
const readTable = (statements, box, source) => {
	const first = statements.findIndex((statement) => statement.start >= box.end);
	if (first < 0 || source.slice(box.end, statements[first].start).trim() !== "" || !isTable(statements[first])) return undefined;

	const rest = statements.slice(first);
	const apart = rest.findIndex((statement, index) => index > 0 && /\n[^\S\n]*\n/.test(source.slice(rest[index - 1].end, statement.start)));

	return source.slice(rest[0].start, rest.at(apart < 0 ? -1 : apart - 1).end);
};

const checkSource = (parseSync, {path, source, lineWidth}) => {
	const violations = [];
	const elseIfs = new Set();

	const report = (node, message) => {
		const line = source.slice(0, node.start).split("\n").length;
		const [text] = source.slice(node.start).split("\n", 1);

		violations.push({path, line, message, text});
	};

	const checkShape = (node) => {
		elseIfs.add(node.alternate);
		if (elseIfs.has(node)) return;

		const indent = /^\s*/.exec(source.slice(source.lastIndexOf("\n", node.start) + 1))[0];
		const branches = readBranches(node, source);
		const isShort = branches.every((branch) => isShortBranch(branch, {indent, source, lineWidth}));
		if (branches.every(({body}) => (body.type === "BlockStatement") !== isShort)) return;

		report(node, isShort ? "한 줄에 들어가는 if는 중괄호 없이 씁니다" : "본문을 같은 줄에 두거나 중괄호 블록으로 씁니다");
	};

	const checkGap = (previous, next) => {
		const gap = source.slice(previous.end, next.start);
		if (gap.trim() !== "") return;

		const blankLines = readBlankLines(previous, next);
		const isApart = /\n[^\S\n]*\n/.test(gap);
		if (blankLines === undefined || isApart === (blankLines === 1)) return;

		report(next, isApart ? "확인하는 값이나 앞의 if에 빈 줄 없이 붙입니다" : "앞 단계와의 사이에 빈 줄을 둡니다");
	};

	const checkNames = (box, table) => {
		const names = box.lines.flatMap((line) => box_name.exec(line)?.[1].split(", ") ?? []);
		let from = 0;

		for (const name of names.filter((item) => code_name.test(item) && item !== "undefined")) {
			const pattern = new RegExp(`(?<![\\w$-])${name.replace(/[.$]/g, "\\$&")}(?![\\w$-])`, "g");
			const isKnown = pattern.test(table);

			pattern.lastIndex = from;
			const found = pattern.exec(table);

			if (!isKnown) report(box, `상자의 이름이 아래 코드에 없습니다(${name})`);
			else if (found === null) report(box, `상자의 이름이 코드와 다른 차례에 있습니다(${name})`);

			from = found?.index ?? from;
		}
	};

	const checkComment = (run, statements) => {
		if (!run.isBox) {
			const limit = run.lines.every((line) => line.includes(" → ")) ? example_line_limit : reason_line_limit;

			if (run.lines.length > limit) report(run, `//는 ${limit}줄까지 씁니다`);

			return;
		}

		const table = readTable(statements, run, source);

		if (table === undefined) report(run, "상자는 파일 맨 바깥의 타입이나 const 위에만 둡니다");
		else checkNames(run, table);
	};

	const {comments, program} = parseSync(path, source);

	for (const run of readCommentRuns(comments, source)) checkComment(run, program.body);

	visitNodes(program, (node) => {
		if (node.type === "IfStatement") checkShape(node);
		if (!block_types.has(node.type)) return;

		const statements = node.body ?? node.consequent;

		statements.slice(1).forEach((next, index) => {
			checkGap(statements[index], next);
		});
	});

	return violations;
};

const listFiles = (path) => {
	if (!statSync(path).isDirectory()) return [path];

	return readdirSync(path)
		.filter((name) => !skipped_folder.test(name))
		.flatMap((name) => listFiles(join(path, name)))
		.filter((file) => checked_file.test(file));
};

const main = async () => {
	const paths = process.argv.slice(2);
	const parser = await findParser();
	if (paths.length === 0 || parser === undefined) {
		console.error(paths.length === 0 ? usage : missing_parser);
		process.exitCode = fail_code;

		return;
	}

	const files = paths.flatMap(listFiles);
	const lineWidth = readLineWidth();
	const violations = files.flatMap((path) => checkSource(parser.parseSync, {path, source: readFileSync(path, "utf8"), lineWidth}));

	for (const {path, line, message, text} of violations) console.log(`${relative(process.cwd(), path)}:${line} ${message}: ${text}`);

	console.log(`파일 ${files.length}개, 위반 ${violations.length}개`);
	process.exitCode = violations.length === 0 ? 0 : fail_code;
};

await main();
