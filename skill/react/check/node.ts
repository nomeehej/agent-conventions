import type {ArrowFunctionExpression, Function as FunctionNode, Node} from "oxc-parser";

import {visitNodes} from "../../check-kit/tree.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 구문 노드의 종류
//
// function_type  본문이 있는 함수의 노드입니다.
// value_wrapper  값을 바꾸지 않고 타입이나 선택적 연결만 더하는 노드입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const function_type = /^(?:ArrowFunctionExpression|FunctionExpression|FunctionDeclaration)$/;
const value_wrapper = /^(?:TSAsExpression|TSSatisfiesExpression|TSNonNullExpression|TSTypeAssertion|ChainExpression)$/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 본문이 있는 함수
//
// @desc  화살표 함수, 함수 식, 함수 선언의 노드입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export type FunctionLike = ArrowFunctionExpression | FunctionNode;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 하위 노드의 목록
//
// @desc  노드와 모든 하위 노드를 코드의 순서대로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listNodes = (root: unknown): Node[] => {
	const nodes: Node[] = [];

	visitNodes<Node>(root, (node) => {
		nodes.push(node);
	});

	return nodes;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함수 노드의 판정
//
// @desc  화살표 함수, 함수 식, 함수 선언인지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const isFunctionNode = (node: Node | null | undefined): node is FunctionLike => function_type.test(node?.type ?? "");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값의 본래 식
//
// @desc  `as`, `satisfies`, `!`, 선택적 연결을 벗긴 식을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const unwrapExpression = (node: Node): Node =>
	value_wrapper.test(node.type) ? unwrapExpression((node as Node & {expression: Node}).expression) : node;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 속성 접근의 시작 이름
//
// @desc        점으로 이어진 접근의 첫 이름을 반환합니다.
// @constraint  대괄호 접근이나 호출이 섞인 식은 undefined를 반환합니다.
// @example     (response.data?.items) → "response"
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readRootName = (expression: Node): string | undefined => {
	const node = unwrapExpression(expression);
	if (node.type === "Identifier") return node.name;
	if (node.type !== "MemberExpression" || node.computed) return undefined;

	return readRootName(node.object);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값을 꺼낸 원본의 이름
//
// @desc     대괄호 접근, `??`와 `||`의 왼쪽까지 따라가 첫 이름을 반환하며, `this.props`는 props로 처리합니다.
// @example  (props.items[0] ?? empty) → "props"
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readSourceRoot = (expression: Node): string | undefined => {
	const node = unwrapExpression(expression);
	if (node.type === "Identifier") return node.name;
	if (node.type === "LogicalExpression") return readSourceRoot(node.left);
	if (node.type !== "MemberExpression") return undefined;
	if (node.object.type !== "ThisExpression") return readSourceRoot(node.object);

	return node.property.type === "Identifier" && node.property.name === "props" ? "props" : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 호출한 함수의 이름
//
// @desc     호출 노드에서 함수의 이름을 반환하며, 속성으로 호출한 경우 마지막 속성의 이름을 반환합니다.
// @example  (React.useEffect()) → "useEffect"
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readCalleeName = (node: Node): string | undefined => {
	if (node.type !== "CallExpression") return undefined;

	const callee = unwrapExpression(node.callee);
	if (callee.type === "Identifier") return callee.name;

	return callee.type === "MemberExpression" && callee.property.type === "Identifier" ? callee.property.name : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 식이 선택하는 값의 목록
//
// @desc  삼항의 두 갈래, `&&`의 오른쪽, `||`와 `??`의 양쪽을 끝까지 따라가 값의 식을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listChoices = (expression: Node): Node[] => {
	const node = unwrapExpression(expression);
	if (node.type === "ConditionalExpression") return [...listChoices(node.consequent), ...listChoices(node.alternate)];
	if (node.type !== "LogicalExpression") return [node];

	return node.operator === "&&" ? listChoices(node.right) : [...listChoices(node.left), ...listChoices(node.right)];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함수가 반환하는 식의 목록
//
// @desc        식 본문이나 return 문의 값을 반환합니다.
// @constraint  안쪽 함수의 return은 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listReturns = (func: FunctionLike): Node[] => {
	const body = func.body;
	if (body === null) return [];
	if (body.type !== "BlockStatement") return [body];

	const nodes = listNodes(body);
	const inner = nodes.filter(isFunctionNode);

	return nodes.flatMap((node) =>
		node.type === "ReturnStatement" && node.argument !== null && !inner.some((item) => item.start < node.start && node.end < item.end)
			? [node.argument]
			: [],
	);
};
