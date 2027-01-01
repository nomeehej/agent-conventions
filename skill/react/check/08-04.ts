import type {Node} from "oxc-parser";

import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {isFunctionNode, listNodes, readCalleeName} from "./node.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// useState로 선언한 상태
//
// scope  상태를 선언한 함수입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface State {
	value: string;
	setter: string;
	scope: Node;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 같은 이름을 다시 선언한 범위
//
// @desc        name을 매개변수, 지역 변수, `catch`의 이름으로 선언한 함수나 블록을 반환합니다.
// @constraint  `useState`의 선언은 상태 자체이므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listShadows = (nodes: Node[], name: string): Node[] => {
	const declares = (pattern: unknown): boolean => listNodes(pattern).some((node) => node.type === "Identifier" && node.name === name);
	const blocks = nodes.filter((node) => node.type === "BlockStatement" || isFunctionNode(node));

	return nodes.flatMap((node): Node[] => {
		if (isFunctionNode(node)) return node.params.some(declares) ? [node] : [];
		if (node.type === "CatchClause") return declares(node.param) ? [node] : [];
		if (node.type !== "VariableDeclarator" || !declares(node.id)) return [];
		if (node.init !== null && readCalleeName(node.init) === "useState") return [];

		const block = blocks.findLast((item) => item.start < node.start && node.end <= item.end);

		return block === undefined ? [] : [block];
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 바깥의 이름을 읽는지 판정
//
// @desc        식이 name을 값으로 읽는지 확인합니다.
// @constraint  속성 이름과, 안쪽 함수나 블록이 같은 이름을 다시 선언한 경우는 읽은 것으로 세지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isRead = (expression: Node, name: string): boolean => {
	const nodes = listNodes(expression);
	const isNamed = (node: Node) => node.type === "Identifier" && node.name === name;
	const shadowing = listShadows(nodes, name);
	const keys = new Set<Node>(
		nodes.flatMap((node): Node[] => {
			if (node.type === "MemberExpression" && !node.computed) return [node.property as Node];

			return node.type === "Property" && !node.computed && !node.shorthand ? [node.key as Node] : [];
		}),
	);

	return nodes.some(
		(node) => isNamed(node) && !keys.has(node) && !shadowing.some((item) => item.start <= node.start && node.end <= item.end),
	);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함수형 갱신의 검사
//
// @desc        `useState`의 갱신 함수에 같은 상태를 읽는 값을 전달한 호출을 반환합니다.
// @constraint  `await`가 있는 값은 갱신 함수 안에서 계산할 수 없으므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const {program} = file;
	if (program === undefined) return [];

	const nodes = listNodes(program);
	const functions = nodes.filter(isFunctionNode);
	const states = nodes.flatMap((node): State[] => {
		if (node.type !== "VariableDeclarator" || node.id.type !== "ArrayPattern" || node.init === null) return [];
		if (readCalleeName(node.init) !== "useState") return [];

		const [value, setter] = node.id.elements;
		if (value?.type !== "Identifier" || setter?.type !== "Identifier") return [];

		const scope: Node = functions.findLast((func) => func.start < node.start && node.end <= func.end) ?? program;

		return [{value: value.name, setter: setter.name, scope}];
	});

	return nodes.flatMap((node): Fault[] => {
		if (node.type !== "CallExpression" || node.callee.type !== "Identifier") return [];

		const name = node.callee.name;
		const state = states.findLast((item) => item.setter === name && item.scope.start <= node.start && node.end <= item.scope.end);
		const next = node.arguments[0] as Node | undefined;
		if (state === undefined || next === undefined || !isRead(next, state.value)) return [];
		if (listNodes(next).some((item) => item.type === "AwaitExpression")) return [];

		const isShadowed = listShadows(nodes, state.value).some(
			(item) => state.scope.start <= item.start && item.end <= state.scope.end && item.start <= node.start && node.end <= item.end,
		);
		if (isShadowed) return [];

		return [
			{start: node.start, message: `이전 상태를 인자로 받아 계산합니다. 예: ${name}((current) => …), setCount((current) => current + 1)`},
		];
	});
};
