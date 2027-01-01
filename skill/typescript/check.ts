import {existsSync, readFileSync} from "node:fs";
import {join, relative, sep} from "node:path";

import {all_option, runAll} from "../check-kit/all.ts";
import {isEntry} from "../check-kit/entry.ts";
import {listFiles} from "../check-kit/files.ts";
import {findParser, missing_parser} from "../check-kit/parser.ts";
import type {ParseSync} from "../check-kit/parser.ts";
import {fail_code, formatViolation, printSummary} from "../check-kit/report.ts";
import type {Violation} from "../check-kit/report.ts";
import {isGenerated, loadRules, runRules} from "../check-kit/rules.ts";
import {isNode, visitNodes, walkTree} from "../check-kit/tree.ts";
import type {SyntaxNode} from "../check-kit/tree.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// if 검사의 상수
//
// default_line_width  `biome.json`에 `lineWidth`가 없는 경우, Biome이 사용하는 한 줄의 너비입니다.
// glob_head           경로 패턴의 앞에서 지우는 `!`, `!!`, `./`입니다. Biome은 `!` 뒤의 `./`를 지우지 않습니다.
// glob_token          Biome의 경로 패턴에서 정규식으로 바꾸는 부분입니다. Biome은 `?`와 `[…]`를 지원하지 않습니다.
// wide_character      한글처럼 두 열을 차지하는 글자입니다.
// exit_types          함수나 반복문을 끝내는 문장입니다. 이 문장으로 끝나는 if는 바로 위의 값에 붙여 씁니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const default_line_width = 80;
const glob_head = /^(?:!!?|(?:\.\/)+)/;
const glob_token = /\\(.)|\{((?:\\.|[^{}\\])*)\}|\*\*\/|\*\*|\*|[.+?^$()|[\]{}]/g;
const wide_character = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/g;
const simple_types = /^(?:Expression|Return|Throw|Continue|Break)Statement$/;
const block_types = new Set(["Program", "BlockStatement", "SwitchCase"]);
const exit_types = /^(?:Return|Throw|Continue|Break)Statement$/;
const checked_file = /(?<!\.d)\.(?:ts|tsx|mts|cts)$/;
const usage = "쓰는 법: node check.ts [--notice] <파일이나 폴더>";
const broken_config = "biome.json을 읽을 수 없습니다. Biome처럼 주석과 끝 쉼표가 없는 JSON만 읽습니다.";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 지역 함수의 알림에 쓰는 상수
//
// handler_name    이벤트 핸들러의 이름입니다. 핸들러는 JSX에 전달되는 함수이므로 알리지 않습니다.
// branch_minimum  함수로 두는 판정의 분기 수입니다. 규칙 3.3이 정합니다.
// depth_maximum   쓰는 자리로 옮긴 코드에 허용되는 콜백과 블록의 깊이입니다. 같은 규칙이 정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const notice_option = "--notice";
const function_types = /^(?:ArrowFunctionExpression|FunctionExpression|FunctionDeclaration)$/;
const handler_name = /^handle(?=[A-Z]|$)/;
const branch_minimum = 3;
const depth_maximum = 4;

interface BiomeSection {
	includes?: string[];
	formatter?: {lineWidth?: number | null};
	javascript?: {formatter?: {lineWidth?: number | null}};
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 줄 너비 설정 하나
//
// globs  너비를 적용하거나 제외하는 경로의 패턴입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface WidthSetting {
	lineWidth: number | null | undefined;
	globs: {isExcluded: boolean; pattern: RegExp}[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// if 문의 분기 하나
//
// head  본문 앞의 글입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Branch {
	head: string;
	body: SyntaxNode;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 지역 함수의 이름이 쓰인 자리
//
// wrappers  함수 안에서 그 자리를 감싼 콜백과 블록입니다.
// isCall    이름이 호출의 대상인지 나타냅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Use {
	functions: SyntaxNode[];
	wrappers: SyntaxNode[];
	isCall: boolean;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선언한 이름 하나
//
// body  함수를 선언한 경우에만 있는 그 함수의 노드입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Declared {
	name: string;
	statement?: SyntaxNode;
	body?: SyntaxNode;
	functions?: SyntaxNode[];
	uses?: Use[];
}

interface Local {
	name: string;
	statement: SyntaxNode;
	body: SyntaxNode;
	functions: SyntaxNode[];
	uses: Use[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 경로 패턴의 정규식 생성
//
// @desc     Biome의 경로 패턴을 정규식의 글로 변환하며, `*`는 폴더 하나의 안에서, `**`는 여러 폴더에 걸쳐 일치합니다.
// @example  ("src/{a,b}/**") → "src/(?:a|b)/.*"
// -----------------------------------------------------------------------------------------------------------------------------------------
const buildGlobSource = (glob: string): string =>
	glob.replace(glob_token, (token: string, escaped: string | undefined, choices: string | undefined) => {
		if (choices !== undefined) return `(?:${choices.split(",").map(buildGlobSource).join("|")})`;
		if (token === "**/") return "(?:.*/)?";
		if (token === "**") return ".*";
		if (token === "*") return "[^/]*";

		return `\\${escaped ?? token}`;
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// Biome 설정 조회
//
// @desc        프로젝트의 `biome.json`을 반환하며, 파일이 없는 경우 빈 설정을 반환합니다.
// @constraint  Biome과 같이, 파일의 맨 앞에 있는 BOM은 허용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readBiomeConfig = (): BiomeSection & {overrides?: BiomeSection[]} => {
	const path = join(process.cwd(), "biome.json");
	if (!existsSync(path)) return {};

	try {
		return JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
	} catch (error) {
		throw new Error(broken_config, {cause: error});
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 줄 너비 설정의 목록 조회
//
// @desc        `biome.json`의 `lineWidth`와 `overrides`의 `lineWidth`를 적용할 경로의 패턴과 함께 적힌 순서대로 반환합니다.
// @constraint  Biome과 같이, 한 항목에서는 `javascript.formatter`의 값이 `formatter`의 값보다 우선합니다.
// @caution     `biome.jsonc`와 `extends`로 가져온 설정은 읽지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listWidthSettings = (): WidthSetting[] => {
	const config = readBiomeConfig();

	return [{...config, includes: ["**"]}, ...(config.overrides ?? [])]
		.map(({includes, formatter, javascript}) => ({
			lineWidth: javascript?.formatter?.lineWidth ?? formatter?.lineWidth,
			globs: (includes ?? []).map((glob) => ({
				isExcluded: glob.startsWith("!"),
				pattern: new RegExp(`^${buildGlobSource(glob.replace(glob_head, ""))}$`),
			})),
		}))
		.filter(({lineWidth}) => lineWidth !== undefined && lineWidth !== null);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일에 적용되는 줄 너비의 판정
//
// @desc        파일의 경로에 맞는 설정 가운데 마지막 설정의 너비를 반환합니다.
// @constraint  Biome과 같이, 한 설정에서는 경로에 마지막으로 맞은 패턴이 포함과 제외를 정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const resolveLineWidth = (path: string, widthSettings: WidthSetting[]): number => {
	const name = relative(process.cwd(), path).split(sep).join("/");
	const setting = widthSettings.findLast(({globs}) => globs.findLast(({pattern}) => pattern.test(name))?.isExcluded === false);

	return setting?.lineWidth ?? default_line_width;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선언된 이름 조회
//
// @desc  변수, 객체 구조분해, 배열 구조분해에서 선언된 이름을 모두 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readPatternNames = (pattern: unknown): string[] => {
	if (!isNode(pattern)) return [];
	if (pattern.type === "Identifier") return [pattern.name as string];
	if (pattern.type === "ObjectPattern") {
		return (pattern.properties ?? []).flatMap((property) => readPatternNames(property.value ?? property.argument));
	}
	if (pattern.type === "ArrayPattern") return (pattern.elements ?? []).flatMap(readPatternNames);

	return readPatternNames(pattern.left ?? pattern.argument);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// if의 분기 조회
//
// @desc  if, else if, else의 조건과 본문을 코드의 순서대로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readBranches = (node: SyntaxNode, source: string, prefix = ""): Branch[] => {
	const consequent = node.consequent as SyntaxNode;
	const branch = {head: `${prefix}${source.slice(node.start, consequent.start)}`, body: consequent};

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
const isShortBranch = ({head, body}: Branch, {indent, source, lineWidth}: {indent: string; source: string; lineWidth: number}): boolean => {
	const statements = body.type === "BlockStatement" ? (body.body as SyntaxNode[]) : [body];
	const [statement] = statements;
	if (statements.length !== 1 || statement === undefined || !simple_types.test(statement.type)) return false;

	const text = source.slice(statement.start, statement.end);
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
const isGuard = (node: SyntaxNode): boolean => {
	if (node.type !== "IfStatement" || isNode(node.alternate)) return false;

	const consequent = node.consequent as SyntaxNode;
	const last = consequent.type === "BlockStatement" ? (consequent.body as SyntaxNode[]).at(-1) : consequent;

	return exit_types.test(last?.type ?? "");
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 문장 사이의 빈 줄 계산
//
// @desc  앞뒤 문장의 종류에 따라 필요한 빈 줄의 수를 반환하며, 기준이 없는 경우 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readBlankLines = (previous: SyntaxNode, next: SyntaxNode): number | undefined => {
	if (isGuard(previous)) return isGuard(next) ? 0 : 1;
	if (previous.type !== "VariableDeclaration" || next.type !== "IfStatement") return undefined;

	const made = new Set((previous.declarations ?? []).flatMap((declaration) => readPatternNames(declaration.id)));
	let isRead = false;

	visitNodes(next.test, (node) => {
		if (node.type === "Identifier" && made.has(node.name as string)) isRead = true;
	});

	return isGuard(next) && isRead ? 0 : 1;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름의 선언 조회
//
// @desc        매개변수, 블록, switch, 반복문, catch에서 선언한 이름을 반환하며, 이름을 붙인 함수는 그 함수의 노드를 함께 반환합니다.
// @constraint  내보낸 선언은 export 문 안의 선언에서 이름을 읽습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readDeclared = (node: SyntaxNode): Declared[] => {
	const ownName = node.type === "FunctionExpression" ? node.id : undefined;
	const params = [ownName, ...(node.params ?? []), node.param].flatMap(readPatternNames).map((name) => ({name}));

	const cases = node.type === "SwitchStatement" ? (node.cases ?? []).map((item) => item.consequent) : [];
	const statements = [node.type === "Program" || node.type === "BlockStatement" ? node.body : [], node.init, node.left, ...cases]
		.flat()
		.filter(isNode)
		.map((statement) => statement.declaration ?? statement);

	const declared = statements.flatMap((statement) => {
		if (statement.type === "FunctionDeclaration") return [{name: statement.id?.name as string, statement, body: statement}];
		if (statement.type !== "VariableDeclaration") return [];

		return (statement.declarations ?? []).flatMap(({id, init}) =>
			readPatternNames(id).map((name) => ({name, statement, body: init && function_types.test(init.type) ? init : undefined})),
		);
	});

	return [...params, ...declared];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 깊이를 더하는 노드 확인
//
// @desc        콜백과 if, for, try, switch의 블록인지 확인합니다.
// @constraint  함수의 본문과 case의 중괄호는 바깥의 함수나 switch와 같은 깊이이므로 따로 세지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isDepthNode = (node: SyntaxNode, parent: SyntaxNode): boolean =>
	function_types.test(node.type) ||
	node.type === "SwitchStatement" ||
	(node.type === "BlockStatement" && !Array.isArray(parent) && !function_types.test(parent.type));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 지역 함수를 찾는 순회의 한 단계
//
// scopes     바깥에서 안쪽의 차례로 쌓인, 이름과 선언의 목록입니다.
// functions  노드를 감싼 함수입니다.
// wrappers   함수 안에서 노드를 감싼 콜백과 블록입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Visit {
	node: SyntaxNode;
	parent: SyntaxNode;
	scopes: Map<string, Declared>[];
	functions: SyntaxNode[];
	wrappers: SyntaxNode[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 지역 함수 조회
//
// @desc        함수 안에서 이름을 붙여 선언한 함수를 모두 찾고, 함수마다 이름이 쓰인 자리와 그 자리를 감싼 콜백과 블록을 함께 반환합니다.
// @constraint  같은 이름이 안쪽에서 다시 선언된 경우, 안쪽의 이름은 바깥 함수의 사용으로 세지 않습니다.
// @caution     파일의 구문을 모두 순회하므로, 알림을 요청받은 경우에만 호출합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listLocalFunctions = (program: SyntaxNode): Local[] => {
	const locals: Local[] = [];
	const root: Visit = {node: program, parent: program, scopes: [], functions: [], wrappers: []};

	walkTree(root, ({node, parent, scopes, functions, wrappers}) => {
		if (node.type === "Identifier") {
			const found = scopes.findLast((scope) => scope.has(node.name as string))?.get(node.name as string);
			found?.uses?.push({functions, wrappers, isCall: parent.type === "CallExpression" && parent.callee === node});
		}

		const outer = function_types.test(node.type) ? [...functions, node] : functions;
		const declared: Declared[] = readDeclared(node).map((item) =>
			item.body === undefined || outer.length === 0 ? item : {...item, functions: outer, uses: []},
		);
		const context = {
			parent: node,
			scopes: declared.length > 0 ? [...scopes, new Map(declared.map((item) => [item.name, item]))] : scopes,
			functions: outer,
			wrappers: functions.length > 0 && isDepthNode(node, parent) ? [...wrappers, node] : wrappers,
		};

		locals.push(...declared.filter((item): item is Local => item.uses !== undefined));

		return Object.entries(node).flatMap(([key, child]) => {
			const value = child as SyntaxNode | undefined;
			const isName = (key === "id" && value?.type === "Identifier") || ((key === "key" || key === "property") && !node.computed);
			const target = isName ? value?.typeAnnotation : child;

			return isNode(target) ? [{node: target, ...context}] : [];
		});
	});

	return locals;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 결과의 분기 수 계산
//
// @desc        함수가 반환하는 값의 갈래 수를 계산하며, 삼항은 두 갈래로 계산합니다.
// @constraint  안쪽 함수의 반환은 계산에서 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const countResults = (node: SyntaxNode): number => {
	if (node.type === "ConditionalExpression") {
		return countResults(node.consequent as SyntaxNode) + countResults(node.alternate as SyntaxNode);
	}
	if (node.type === "AwaitExpression") return countResults(node.argument as SyntaxNode);
	if (isNode(node.expression)) return countResults(node.expression);

	return 1;
};

const countBranches = (body: SyntaxNode): number => {
	const returned: SyntaxNode[] = [];

	walkTree(body, (node) => {
		if (node.type !== "ReturnStatement") return Object.values(node).filter((child) => isNode(child) && !function_types.test(child.type));

		if (isNode(node.argument)) returned.push(node.argument);

		return [];
	});

	return returned.reduce((sum, node) => sum + countResults(node), 0);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함수로 두어야 하는 함수의 확인
//
// @desc  재귀, 제너레이터, 타입 가드, 동기 함수에서 호출하는 비동기 함수, 분기가 셋 이상인 판정인지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isFunctionRequired = ({body, uses}: Local, use: Use): boolean | undefined =>
	uses.length > 1 ||
	body.generator ||
	body.returnType?.typeAnnotation?.type === "TSTypePredicate" ||
	(body.async && !use.functions.at(-1)?.async) ||
	((body.body as SyntaxNode).type === "BlockStatement" ? countBranches(body.body as SyntaxNode) : countResults(body.body as SyntaxNode)) >=
		branch_minimum;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 쓰는 자리로 옮긴 코드의 깊이 계산
//
// @desc        쓰는 자리를 감싼 콜백과 블록의 수에 함수의 본문에서 겹치는 수를 더해 반환합니다.
// @constraint  한 줄로 적힌 콜백은 여러 줄의 본문이 그 안에 들어가는 경우에만 셉니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const countMovedDepth = ({body}: Local, use: Use, source: string): number => {
	const isWide = (first: SyntaxNode, last = first) => source.slice(first.start, last.end).includes("\n");
	const block = body.body as SyntaxNode;
	const inside = block.body as SyntaxNode[];
	const statements = block.type === "BlockStatement" && inside.length > 0 ? inside : [block];
	const isWideBody = isWide(statements[0] as SyntaxNode, statements.at(-1));

	const depths: number[] = [];

	walkTree({node: block, parent: body, outerDepth: 0}, ({node, parent, outerDepth}) => {
		const depth = outerDepth + (isDepthNode(node, parent) && isWide(node) ? 1 : 0);

		depths.push(depth);

		return Object.values(node)
			.filter(isNode)
			.map((child) => ({node: child, parent: node, outerDepth: depth}));
	});

	return use.wrappers.filter((node) => isWideBody || isWide(node)).length + depths.reduce((left, right) => Math.max(left, right), 0);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 지역 함수의 알림 조회
//
// @desc        다른 지역 함수를 부르는 지역 함수와 한 번만 쓰이는 지역 함수를 찾아 위치와 메시지를 반환합니다.
// @constraint  값으로 전달되는 함수와 이벤트 핸들러는 함수로 두어야 하므로 알리지 않습니다.
// @constraint  쓰는 자리로 옮기면 깊어지는 함수는 한 번만 쓰이는 함수로 알리지 않습니다.
// @caution     알림은 위반이 아니므로, 함수를 합치거나 호출하는 자리로 옮길지는 리뷰에서 정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findLocalNotices = (program: SyntaxNode, source: string): {node: SyntaxNode; message: string}[] => {
	const locals = listLocalFunctions(program);
	const bodies = new Set(locals.map(({body}) => body));

	return locals
		.filter(({name, uses}) => !handler_name.test(name) && uses.every(({isCall}) => isCall))
		.flatMap((local) => {
			const {name, statement, body, functions} = local;
			const callees = locals.filter(
				(other) =>
					other !== local &&
					!other.functions.includes(body) &&
					!functions.includes(other.body) &&
					other.uses.some((use) => use.isCall && use.functions.findLast((item) => bodies.has(item)) === body),
			);
			const outside = local.uses.filter((use) => !use.functions.includes(body));
			const isInlinable =
				outside.length === 1 && !isFunctionRequired(local, outside[0]) && countMovedDepth(local, outside[0], source) <= depth_maximum;

			return [
				...(callees.length > 0
					? [`다른 지역 함수를 부르는 지역 함수입니다(${name} → ${callees.map((item) => item.name).join(", ")})`]
					: []),
				...(isInlinable ? [`한 번만 쓰이는 지역 함수입니다(${name})`] : []),
			].map((message) => ({node: statement, message: `알림: ${message}`}));
		})
		.sort((left, right) => left.node.start - right.node.start);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일 하나를 검사하는 데 필요한 값
//
// lineWidth  Biome이 그 파일에 적용하는 한 줄의 너비입니다.
// isNoticed  지역 함수의 알림도 찾을지 나타냅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface CheckSourceParams {
	path: string;
	source: string;
	lineWidth: number;
	isNoticed: boolean;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일 하나의 검사
//
// @desc  분기의 형식과 문장 사이의 빈 줄을 검사하며, 위반과 지역 함수의 알림을 위치와 함께 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const checkSource = (parseSync: ParseSync, {path, source, lineWidth, isNoticed}: CheckSourceParams) => {
	const violations: Violation[] = [];
	const notices: Violation[] = [];
	const elseIfs = new Set<SyntaxNode | null | undefined>();

	const report = (node: SyntaxNode, message: string, items = violations) => {
		const line = source.slice(0, node.start).split("\n").length;
		const [text = ""] = source.slice(node.start).split("\n", 1);

		items.push({path, line, message, text});
	};

	const checkShape = (node: SyntaxNode) => {
		elseIfs.add(node.alternate);
		if (elseIfs.has(node)) return;

		const [indent = ""] = /^\s*/.exec(source.slice(source.lastIndexOf("\n", node.start) + 1)) ?? [];
		const branches = readBranches(node, source);
		const isShort = branches.every((branch) => isShortBranch(branch, {indent, source, lineWidth}));
		if (branches.every(({body}) => (body.type === "BlockStatement") !== isShort)) return;

		report(node, isShort ? "한 줄에 들어가는 if는 중괄호 없이 씁니다" : "본문을 같은 줄에 두거나 중괄호 블록으로 씁니다");
	};

	const checkGap = (previous: SyntaxNode, next: SyntaxNode) => {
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

		const statements = (node.body ?? node.consequent) as SyntaxNode[];

		statements.slice(1).forEach((next, index) => {
			checkGap(statements[index] as SyntaxNode, next);
		});
	});

	for (const {node, message} of isNoticed ? findLocalNotices(program as unknown as SyntaxNode, source) : []) report(node, message, notices);

	return {violations, notices};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일의 if와 빈 줄 검사
//
// @desc  파일마다 분기의 형식과 문장 사이의 빈 줄을 확인하여, 위반과 지역 함수의 알림을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findOwnFaults = (files: string[], parseSync: ParseSync, isNoticed: boolean) => {
	const widthSettings = listWidthSettings();
	const results = files.flatMap((path) => {
		const source = readFileSync(path, "utf8");
		if (isGenerated({path, source: source.replace(/^\uFEFF/, "")})) return [];

		return [checkSource(parseSync, {path, source, lineWidth: resolveLineWidth(path, widthSettings), isNoticed})];
	});

	return {violations: results.flatMap((result) => result.violations), notices: results.flatMap((result) => result.notices)};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사 실행
//
// @desc        전달된 파일을 모두 검사하고, 위반이 있는 경우 종료 코드를 1로 설정합니다.
// @constraint  알림은 `--notice`를 전달한 경우에만 출력하며, 종료 코드를 변경하지 않습니다.
// @caution     마지막 줄을 읽어 검사가 끝났는지 확인하는 도구가 있으므로, 마지막 줄의 형식을 변경하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const main = async () => {
	if (process.argv.includes(all_option)) return runAll();

	const selected = await loadRules(process.argv.slice(2), import.meta.url);
	if (selected === undefined) return;

	const paths = selected.rest.filter((arg) => arg !== notice_option);
	const isNoticed = selected.rest.includes(notice_option);
	const parser = await findParser();
	if (paths.length === 0 || parser === undefined) {
		console.error(paths.length === 0 ? usage : missing_parser);
		process.exitCode = fail_code;

		return;
	}

	const files = paths.flatMap((path) => listFiles(path, checked_file));
	const found = findOwnFaults(files, parser.parseSync, isNoticed);

	const violations = [...found.violations.map(formatViolation), ...runRules(selected.rules, files, parser.parseSync)];
	const notices = found.notices.map(formatViolation);

	for (const line of [...violations, ...notices]) console.log(line);

	if (isNoticed) console.log(`알림 ${notices.length}개`);

	printSummary(files.length, violations.length);
};

if (isEntry(import.meta.url)) void main();
