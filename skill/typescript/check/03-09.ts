import type {Node} from "oxc-parser";

import type {CheckedFile} from "../../check-kit/parser.ts";
import type {RuleCheck} from "../../check-kit/rules.ts";
import {isTestFile, listDeclared, listNodes} from "./syntax.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 3.9 검사의 상수
//
// banned_verbs  쓰지 않는 동사와, 대신 쓰는 동사, 그 동사의 예입니다.
// fixture_verb  fixture와 mock의 데이터를 만드는 함수에 쓰는 동사입니다.
// key_name      `productListQueryKey`처럼 쿼리 키의 이름으로 끝나는 함수의 이름입니다.
// key_getter    키를 만들면서 `get`으로 지은 이름입니다. 괄호는 `get` 뒤의 대상입니다.
// key_verbs     쿼리 키로 끝나는 이름의 첫 낱말로 허용하는 동사입니다.
// first_word    camelCase 이름의 첫 낱말입니다. 대문자로 시작하는 컴포넌트와 타입의 이름은 일치하지 않습니다.
//
// @caution  render, search, print, cut, inspect는 실제 코드에서 화면 그리기, 검색 조작, 출력, 끊기, 명령의 이름처럼 다른 뜻으로 씁니다.
// @caution  select는 라이브러리의 말과 겹치고, test, order, total, new는 명사나 형용사로 시작하는 이름과 겹칩니다.
// @caution  fix와 clean은 파일이나 자원을 고치고 치우는 효과에도 쓰는 말이므로 넣지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const banned_verbs = [
	{verbs: /^(?:retrieve|obtain)$/, use: "get, find, load", example: "loadProductExport()"},
	{verbs: /^lookup$/, use: "find", example: "findPathWithin(params)"},
	{verbs: /^choose$/, use: "pick, resolve", example: "pickNextNode(nodes)"},
	{verbs: /^determine$/, use: "resolve", example: "resolveBoardUrl(publicUrl)"},
	{verbs: /^gather$/, use: "collect", example: "collectCalleeNames(node)"},
	{verbs: /^make$/, use: "create, build", example: "createMaskStream()"},
	{verbs: /^(?:construct|assemble|compose)$/, use: "build", example: "buildApiError(code)"},
	{verbs: /^combine$/, use: "merge", example: "mergeSettings(base, own)"},
	{verbs: /^(?:convert|transform|map)$/, use: "to, parse, format, normalize, build", example: "toSeconds(milliseconds)"},
	{verbs: /^serialize$/, use: "stringify", example: "stringifySearch(params)"},
	{verbs: /^sanitize$/, use: "normalize", example: "normalizeTicketKey(key)"},
	{verbs: /^shorten$/, use: "trim, truncate", example: "truncateTitle(title)"},
	{verbs: /^separate$/, use: "split", example: "splitTextLines(text)"},
	{verbs: /^concat$/, use: "join", example: "joinTextLines(lines)"},
	{verbs: /^(?:compute|calc)$/, use: "calculate", example: "calculateShare(part, whole)"},
	{verbs: /^(?:contains|includes)$/, use: "has", example: "hasOpenAsk(node)"},
	{verbs: /^needs$/, use: "should", example: "shouldShowSummary(node)"},
	{verbs: /^verify$/, use: "validate, check", example: "validateProductForm(form)"},
	{verbs: /^(?:guess|infer)$/, use: "detect", example: "detectAgent(env)"},
	{verbs: /^(?:do|process|manage|perform|execute)$/, use: "결과나 효과를 나타내는 동사", example: "filterActiveUsers(rows)"},
];
const fixture_verb = "make";
const key_name = /[a-z]QueryKey$/;
const key_getter = /^get([A-Z]\w*QueryKey)$/;
const key_verbs = new RegExp(
	`^(?:${[
		"get|find|pick|resolve|extract|list|collect|read|load|fetch|create|build|generate|merge|with|clone|define|make",
		"to|parse|format|stringify|encode|decode|escape|normalize|replace|mask|trim|truncate|pad|wrap|unwrap|split|join",
		"filter|sort|group|move|insert|append|count|sum|calculate|measure|compare|clamp|round",
		"is|has|can|should|check|validate|assert|ensure|detect|match|handle|use|on",
		"add|remove|delete|set|reset|clear|update|save|write|open|close|show|hide|start|stop|enable|disable|lock|unlock",
		"register|unregister|subscribe|unsubscribe|send|receive|import|export|upload|download",
		"apply|run|sync|wait|retry|cancel|log|focus|scroll|toggle|mark|record|notify|copy|rename|restore|undo|invalidate|refetch|prefetch",
	].join("|")})$`,
);
const first_word = /^[a-z]+(?=[A-Z0-9_]|$)/;

export const unseenExamples = ["03-incorrect"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 계약의 키로 전달되는 이름의 목록 조회
//
// @desc  호출에 넘긴 객체에 축약 속성으로 적힌 이름을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listContractNames = (node: Node): string[] => {
	if (node.type !== "CallExpression" && node.type !== "NewExpression") return [];

	return node.arguments.flatMap((argument) =>
		argument.type === "ObjectExpression"
			? argument.properties.flatMap((property) =>
					property.type === "Property" && property.shorthand && property.key.type === "Identifier" ? [property.key.name] : [],
				)
			: [],
	);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 배열의 첫 글 조회
//
// @desc     바로 적은 배열의 첫 항목이 글인 경우 그 글을 반환합니다.
// @example  ["loans", id] as const → "loans"
// -----------------------------------------------------------------------------------------------------------------------------------------
const readHead = (value: Node | null | undefined): string | undefined => {
	if (value?.type === "TSAsExpression" || value?.type === "TSSatisfiesExpression") return readHead(value.expression);

	const [head] = value?.type === "ArrayExpression" ? value.elements : [];

	return head?.type === "Literal" && typeof head.value === "string" ? head.value : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 키를 만드는 함수의 이름 조회
//
// @desc        키의 첫 글을 이름으로 삼았거나 `get`으로 지은, 배열을 바로 반환하는 함수 선언과 const 함수의 이름을 반환합니다.
// @constraint  extendQueryKey처럼 키를 받아 바꾸는 함수는 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listKeyBuilders = (node: Node): string[] => {
	const heads = (body: Node | null | undefined): (string | undefined)[] =>
		body?.type === "BlockStatement"
			? body.body.map((item) => (item.type === "ReturnStatement" ? readHead(item.argument) : undefined))
			: [readHead(body)];
	const named = (name: string, body: Node | null | undefined): string[] => {
		const [first = ""] = first_word.exec(name) ?? [];
		const [, target] = key_getter.exec(name) ?? [];
		const resource = target ? `${target.charAt(0).toLowerCase()}${target.slice(1)}` : name;
		const [subject = first] = first_word.exec(resource) ?? [];

		return subject && heads(body).some((head) => head?.startsWith(subject)) ? [name] : [];
	};

	if (node.type === "FunctionDeclaration") return named(node.id?.name ?? "", node.body as Node | null);
	if (node.type !== "VariableDeclarator" || node.id.type !== "Identifier") return [];

	return node.init?.type === "ArrowFunctionExpression" ? named(node.id.name, node.init.body as Node) : [];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함수 이름의 동사 검사
//
// @desc        이름이 쓰지 않는 동사로 시작하는 함수와, 동사 없이나 `get`으로 쿼리 키의 배열을 만드는 함수를 위반으로 반환합니다.
// @constraint  호출에 넘긴 객체의 키와 같은 이름은 바깥의 계약이 정한 이름으로 처리합니다.
// @constraint  fixture와 mock, 테스트 파일의 make는 제외합니다.
// @caution     03-incorrect의 예제는 쓰는 동사를 뜻에 맞지 않게 쓴 이름이므로, 검사로 판단하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	const nodes = listNodes(file.program);
	const contracts = new Set(nodes.flatMap(listContractNames));
	const builders = new Set(nodes.flatMap(listKeyBuilders));

	return nodes
		.flatMap(listDeclared)
		.filter((declared) => !contracts.has(declared.name))
		.flatMap((declared) => {
			const [verb = ""] = first_word.exec(declared.name) ?? [];
			const banned = banned_verbs.find((entry) => entry.verbs.test(verb));
			const [, target] = key_getter.exec(declared.name) ?? [];
			if (target && builders.has(declared.name)) {
				return [{start: declared.start, message: `쿼리 키의 배열을 만드는 함수는 get이 아니라 build로 짓습니다. 예: build${target}`}];
			}
			if (banned === undefined && builders.has(declared.name) && key_name.test(declared.name) && !key_verbs.test(verb)) {
				const built = `build${declared.name.charAt(0).toUpperCase()}${declared.name.slice(1)}`;

				return [{start: declared.start, message: `함수 이름은 동사로 시작합니다. 쿼리 키를 만드는 함수는 build로 짓습니다. 예: ${built}`}];
			}
			if (banned === undefined || (verb === fixture_verb && isTestFile(file.path))) return [];

			return [{start: declared.start, message: `함수 이름의 ${verb}를 ${banned.use}(으)로 바꿉니다. 예: ${banned.example}`}];
		});
};
