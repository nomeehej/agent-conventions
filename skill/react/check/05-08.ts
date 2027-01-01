import type {Node} from "oxc-parser";

import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {isJsx, listComponents} from "./component.ts";
import {isFunctionNode, listNodes, listReturns, readCalleeName, unwrapExpression} from "./node.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 분기의 위반 문구
//
// ternary  JSX 자식 자리에서 요소를 선택하는 삼항의 문구입니다.
// number   `&&` 왼쪽에 길이를 둔 문구입니다.
// hidden   컴포넌트 전체를 `&&`나 삼항으로 숨긴 문구입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const ternary = '요소를 선택하는 삼항 대신 분기마다 &&를 씁니다. 예: {view === "chart" && <Chart />}{view === "table" && <Table />}';
const number = "`&&` 왼쪽의 length는 0이 화면에 표시됩니다. 비교식으로 씁니다. 예: {rows.length > 0 && <BulkBar />}";
const hidden = "컴포넌트 전체는 이른 반환으로 숨깁니다. 예: if (!props.isVisible) return null;";

// -----------------------------------------------------------------------------------------------------------------------------------------
// map의 콜백이 반환하는 식
//
// @desc  `map`, `flatMap` 호출인 경우 콜백이 반환하는 식을, 그 밖에는 빈 목록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listMapped = (node: Node): Node[] => {
	if (node.type !== "CallExpression" || !/^(?:flatMap|map)$/.test(readCalleeName(node) ?? "")) return [];

	const callback = node.arguments[0] as Node | undefined;

	return callback !== undefined && isFunctionNode(callback) ? listReturns(callback) : [];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 요소를 나타내는 식의 판정
//
// @desc  JSX이거나, 분기나 map의 결과에 JSX가 있는 식인지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isElement = (expression: Node): boolean => {
	const node = unwrapExpression(expression);
	if (node.type === "ConditionalExpression") return isElement(node.consequent) || isElement(node.alternate);
	if (node.type === "LogicalExpression") return isElement(node.right) || (node.operator !== "&&" && isElement(node.left));

	return isJsx(node) || listMapped(node).some(isElement);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 숫자를 나타내는 조건의 판정
//
// @desc  `&&`로 이어진 조건 가운데 `length` 속성을 그대로 둔 항이 있는지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const hasLength = (expression: Node): boolean => {
	const node = unwrapExpression(expression);
	if (node.type === "LogicalExpression") return node.operator === "&&" && (hasLength(node.left) || hasLength(node.right));

	return node.type === "MemberExpression" && node.property.type === "Identifier" && node.property.name === "length";
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 자식 자리의 분기 검사
//
// @desc  자식 자리의 식을 분기와 map을 따라 확인하여, 삼항과 길이 조건의 위반을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const checkChild = (expression: Node): Fault[] => {
	const node = unwrapExpression(expression);
	if (node.type === "ConditionalExpression") {
		return isElement(node) ? [{start: node.start, message: ternary}] : [...checkChild(node.consequent), ...checkChild(node.alternate)];
	}
	if (node.type !== "LogicalExpression") return listMapped(node).flatMap(checkChild);
	if (node.operator !== "&&") return [...checkChild(node.left), ...checkChild(node.right)];

	const own = hasLength(node.left) ? [{start: node.start, message: number}] : [];

	return [...own, ...checkChild(node.right)];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 컴포넌트를 숨기는 반환의 판정
//
// @desc  반환하는 식이 `조건 && 요소`이거나 한쪽이 null, false, undefined인 삼항인지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isHiding = (expression: Node): boolean => {
	const node = unwrapExpression(expression);
	if (node.type === "LogicalExpression") return node.operator === "&&" && isElement(node.right);
	if (node.type !== "ConditionalExpression") return false;

	const sides = [node.consequent, node.alternate];

	const isEmpty = (side: Node): boolean =>
		(side.type === "Literal" && (side.value === null || side.value === false)) || (side.type === "Identifier" && side.name === "undefined");

	return sides.some(isEmpty) && sides.some(isElement);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// JSX 분기의 검사
//
// @desc  `.tsx`에서 요소를 선택하는 삼항, `&&` 왼쪽의 길이, 컴포넌트 전체를 숨기는 반환을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	if (!file.path.endsWith(".tsx")) return [];

	const inChildren = listNodes(file.program).flatMap((node) => {
		if (node.type !== "JSXElement" && node.type !== "JSXFragment") return [];

		return node.children.flatMap((child) => (child.type === "JSXExpressionContainer" ? checkChild(child.expression as Node) : []));
	});
	const inReturns = listComponents(file.program).flatMap((component) =>
		listReturns(component.func)
			.filter(isHiding)
			.map((node) => ({start: node.start, message: hidden})),
	);

	return [...inChildren, ...inReturns];
};
