import type {Node} from "oxc-parser";

import type {CheckedFile} from "../../check-kit/parser.ts";
import type {RuleCheck} from "../../check-kit/rules.ts";
import {listNodes} from "./syntax.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 4.1 검사의 상수
//
// comparator_type  배열의 sort가 비교 함수로 받는 식입니다. 객체와 글을 받는 sort는 배열의 정렬이 아닙니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const comparator_type = /^(?:Identifier|MemberExpression|ArrowFunctionExpression|FunctionExpression)$/;

const sort_message =
	'.sort() 대신 원본을 바꾸지 않는 정렬을 씁니다. 예: sortBy(orders, ["orderedAt"]), 원시값은 counts.toSorted((a, b) => a - b)';

// -----------------------------------------------------------------------------------------------------------------------------------------
// URLSearchParams를 담은 이름 조회
//
// @desc  new URLSearchParams를 받거나 그 타입을 적은 변수와 매개변수의 이름을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listParamsNames = (node: Node, source: string): string[] => {
	if (node.type === "VariableDeclarator" && node.init?.type === "NewExpression" && node.id.type === "Identifier") {
		return source.slice(node.init.callee.start, node.init.callee.end) === "URLSearchParams" ? [node.id.name] : [];
	}
	if (node.type !== "Identifier" || !node.typeAnnotation) return [];

	const type = source.slice(node.typeAnnotation.typeAnnotation.start, node.typeAnnotation.typeAnnotation.end);

	return type === "URLSearchParams" ? [node.name] : [];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 데이터베이스 조회의 결과 판정
//
// @desc        `find()`나 `find({…})`의 결과인 경우 참을 반환합니다.
// @constraint  배열의 find는 함수를 받습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isQuery = (node: Node): boolean =>
	node.type === "CallExpression" &&
	node.callee.type === "MemberExpression" &&
	node.callee.property.type === "Identifier" &&
	node.callee.property.name === "find" &&
	(node.arguments.length === 0 || node.arguments[0]?.type === "ObjectExpression");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 배열의 정렬 호출 판정
//
// @desc        인자가 없거나 비교 함수 하나를 받는 `.sort` 호출인 경우 참을 반환합니다.
// @constraint  URLSearchParams의 sort는 배열의 정렬이 아니므로, 그 값을 담은 이름과 SearchParams가 있는 대상은 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isArraySort = (node: Node, source: string, params: Set<string>): boolean => {
	if (node.type !== "CallExpression" || node.callee.type !== "MemberExpression") return false;
	if (node.callee.computed || node.callee.property.type !== "Identifier" || node.callee.property.name !== "sort") return false;

	const target = source.slice(node.callee.object.start, node.callee.object.end);
	if (/searchParams/i.test(target) || params.has(target) || isQuery(node.callee.object)) return false;

	return node.arguments.length === 0 || (node.arguments.length === 1 && comparator_type.test(node.arguments[0]?.type ?? ""));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 배열 정렬의 검사
//
// @desc  원본을 바꾸는 `.sort` 호출을 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	const nodes = listNodes(file.program);
	const params = new Set(nodes.flatMap((node) => listParamsNames(node, file.source)));

	return nodes
		.filter((node) => isArraySort(node, file.source, params))
		.map((node) => ({start: node.type === "CallExpression" ? node.callee.end : node.start, message: sort_message}));
};
