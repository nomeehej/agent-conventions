import type {Node} from "oxc-parser";

import type {CheckedFile} from "../../check-kit/parser.ts";
import type {RuleCheck} from "../../check-kit/rules.ts";
import {isTestFile, listNodes} from "./syntax.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 5.1 검사의 상수
//
// function_types  매개변수를 갖는 함수의 노드입니다.
// index_methods   찾지 못하면 `-1`을 반환하는 메서드입니다.
//
// @constraint  `0`, `""`, `[]`는 없을 때도 사실인지 뜻으로 판단하고, 참과 거짓은 플래그의 값이므로 검사하지 않습니다.
// @constraint  테스트의 값은 표본이므로 검사하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const function_types = /^(?:ArrowFunctionExpression|FunctionExpression|FunctionDeclaration)$/;
const index_methods = /^(?:indexOf|lastIndexOf|findIndex|findLastIndex|search)$/;
const fill_message =
	"빈 값이 아닌 대체값은 선언된 이름으로 적습니다. 예: settings.supportEmail ?? support_email_default, parseAsInteger.withDefault(pagination_default_page)";

export const unseenExamples = ["03-incorrect"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 제품이 정한 값의 판정
//
// @desc  0이 아닌 수나 비지 않은 글을 그대로 적은 식인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isChosen = (node: Node | null | undefined): boolean => {
	if (node?.type === "Literal") return (typeof node.value === "number" || typeof node.value === "string") && Boolean(node.value);
	if (node?.type === "TemplateLiteral") return node.expressions.length === 0 && Boolean(node.quasis[0]?.value.raw);

	return node?.type === "UnaryExpression" && node.operator === "-" && isChosen(node.argument);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 찾지 못한 자리의 판정
//
// @desc  `text?.indexOf(mark) ?? -1`처럼 위치를 찾는 메서드가 없는 값에도 같은 `-1`을 채운 식인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isMissingIndex = (left: Node, right: Node, source: string): boolean => {
	const call = left.type === "ChainExpression" ? left.expression : left;
	if (call.type !== "CallExpression" || call.callee.type !== "MemberExpression" || call.callee.property.type !== "Identifier") return false;

	return index_methods.test(call.callee.property.name) && source.slice(right.start, right.end) === "-1";
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 대체값의 조회
//
// @desc        `??`, `||`, `??=`, `||=`의 오른쪽, 매개변수와 구조분해의 기본값, URL 파서의 `withDefault`에 적은 식을 반환합니다.
// @constraint  `withDefault`는 `parseAs…`로 시작하는 파서의 것만 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listFills = (node: Node, source: string): Node[] => {
	if (node.type === "LogicalExpression") return node.operator === "&&" || isMissingIndex(node.left, node.right, source) ? [] : [node.right];
	if (node.type === "AssignmentExpression") return node.operator === "??=" || node.operator === "||=" ? [node.right] : [];

	const patterns = (() => {
		if (function_types.test(node.type) && "params" in node) return node.params;

		return node.type === "VariableDeclarator" && node.id.type !== "Identifier" ? node.id : undefined;
	})();
	if (patterns !== undefined) return listNodes(patterns).flatMap((inner) => (inner.type === "AssignmentPattern" ? [inner.right] : []));
	if (node.type !== "CallExpression" || node.callee.type !== "MemberExpression") return [];

	const {object, property} = node.callee;
	if (property.type !== "Identifier" || property.name !== "withDefault") return [];

	const isParser = listNodes(object).some((inner) => inner.type === "Identifier" && inner.name.startsWith("parseAs"));

	return isParser ? node.arguments.filter((argument) => argument.type !== "SpreadElement") : [];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 대체값의 검사
//
// @desc  선언된 이름 없이 값을 그대로 적은 대체값을 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	if (isTestFile(file.path)) return [];

	const filled = listNodes(file.program)
		.flatMap((node) => listFills(node, file.source))
		.filter(isChosen);

	return [...new Set(filled.map((node) => node.start))].map((start) => ({start, message: fill_message}));
};
