import {existsSync, readdirSync, readFileSync, statSync} from "node:fs";
import {createRequire} from "node:module";
import {join, relative} from "node:path";
import {pathToFileURL} from "node:url";

// -----------------------------------------------------------------------------------------------------------------------------------------
// if 검사의 상수
//
// default_line_width  `biome.json`에 `lineWidth`가 없는 경우, Biome이 사용하는 한 줄의 너비입니다.
// wide_character      한글처럼 두 열을 차지하는 글자입니다.
// exit_types          함수나 반복문을 끝내는 문장입니다. 이 문장으로 끝나는 if는 바로 위의 값에 붙여 씁니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const fail_code = 1;
const default_line_width = 80;
const line_width_setting = /"lineWidth":\s*(\d+)/;
const wide_character = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/g;
const simple_types = /^(?:Expression|Return|Throw|Continue|Break)Statement$/;
const block_types = new Set(["Program", "BlockStatement", "SwitchCase"]);
const exit_types = /^(?:Return|Throw|Continue|Break)Statement$/;
const skipped_folder = /^(?:node_modules|dist|build|coverage|\..+)$/;
const checked_file = /(?<!\.d)\.(?:ts|tsx|mts|cts)$/;
const usage = "쓰는 법: node check.mjs <파일이나 폴더>";
const missing_parser = "oxc-parser가 없습니다. 검사할 프로젝트에 개발 의존성으로 설치합니다.";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 구문 분석기 조회
//
// @desc        검사할 프로젝트의 oxc-parser를 먼저 찾고, 없는 경우 이 파일의 위치에서 찾아 반환합니다.
// @constraint  프로젝트에 설치된 버전으로 읽어야 그 프로젝트의 문법과 일치합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findParser = async () => {
	for (const base of [join(process.cwd(), "package.json"), import.meta.url]) {
		try {
			return await import(pathToFileURL(createRequire(base).resolve("oxc-parser")).href);
		} catch {}
	}

	return undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 한 줄의 너비 조회
//
// @desc  `biome.json`의 `lineWidth`를 읽어 한 줄에 들어가는 열의 수를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readLineWidth = () => {
	const path = join(process.cwd(), "biome.json");
	const setting = existsSync(path) ? line_width_setting.exec(readFileSync(path, "utf8")) : null;

	return setting === null ? default_line_width : Number(setting[1]);
};

const isNode = (value) => value !== null && typeof value === "object";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 구문 트리 순회
//
// @desc  노드와 모든 자식 노드를 코드의 순서대로 visit에 전달합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const visitNodes = (node, visit) => {
	if (typeof node.type === "string") visit(node);

	for (const child of Object.values(node)) if (isNode(child)) visitNodes(child, visit);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선언된 이름 조회
//
// @desc  변수, 객체 구조분해, 배열 구조분해에서 선언된 이름을 모두 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readPatternNames = (pattern) => {
	if (!isNode(pattern)) return [];
	if (pattern.type === "Identifier") return [pattern.name];
	if (pattern.type === "ObjectPattern") {
		return pattern.properties.flatMap((property) => readPatternNames(property.value ?? property.argument));
	}
	if (pattern.type === "ArrayPattern") return pattern.elements.flatMap(readPatternNames);

	return readPatternNames(pattern.left ?? pattern.argument);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// if의 분기 조회
//
// @desc  if, else if, else의 조건과 본문을 코드의 순서대로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readBranches = (node, source, prefix = "") => {
	const branch = {head: `${prefix}${source.slice(node.start, node.consequent.start)}`, body: node.consequent};

	if (!isNode(node.alternate)) return [branch];
	if (node.alternate.type === "IfStatement") return [branch, ...readBranches(node.alternate, source, "else ")];

	return [branch, {head: "else ", body: node.alternate}];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 짧은 분기 확인
//
// @desc     중괄호 없이 한 줄에 들어가는 분기인지 확인합니다.
// @caution  주석이 있는 본문을 한 줄로 옮기면 주석이 삭제되므로, 짧은 분기로 처리하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 종료 if 확인
//
// @desc  else가 없고 본문이 return, throw, continue, break로 끝나는 if인지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isGuard = (node) => {
	if (node.type !== "IfStatement" || isNode(node.alternate)) return false;

	const last = node.consequent.type === "BlockStatement" ? node.consequent.body.at(-1) : node.consequent;

	return exit_types.test(last?.type);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 문장 사이의 빈 줄 계산
//
// @desc  앞뒤 문장의 종류에 따라 필요한 빈 줄의 수를 반환하며, 기준이 없는 경우 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일 하나의 검사
//
// @desc  분기의 형식과 문장 사이의 빈 줄을 검사하며, 위반의 위치와 메시지를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

	const {program} = parseSync(path, source);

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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사할 파일 조회
//
// @desc  폴더에서는 TypeScript 파일만 찾고, 파일이 전달된 경우 확장자와 관계없이 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listFiles = (path) => {
	if (!statSync(path).isDirectory()) return [path];

	return readdirSync(path)
		.filter((name) => !skipped_folder.test(name))
		.flatMap((name) => listFiles(join(path, name)))
		.filter((file) => checked_file.test(file));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사 실행
//
// @desc  전달된 파일을 모두 검사하고, 위반이 있는 경우 종료 코드를 1로 설정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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
