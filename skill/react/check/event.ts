import type {Node, Program} from "oxc-parser";

import {listNodes} from "./node.ts";

const event_prop = /^on(?=[A-Z])/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// JSX의 이벤트 프롭 하나
//
// event  프롭 이름에서 `on`을 뺀 이름입니다.
// value  중괄호 안의 식입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface EventProp {
	event: string;
	value: Node;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이벤트 프롭의 목록
//
// @desc  JSX에서 식을 전달한 `on*` 프롭을 모두 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listEventProps = (program: Program | undefined): EventProp[] =>
	listNodes(program).flatMap((node) => {
		if (node.type !== "JSXAttribute" || node.name.type !== "JSXIdentifier" || !event_prop.test(node.name.name)) return [];
		if (node.value?.type !== "JSXExpressionContainer" || node.value.expression.type === "JSXEmptyExpression") return [];

		return [{event: node.name.name.replace(event_prop, ""), value: node.value.expression as Node}];
	});
