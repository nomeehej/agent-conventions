import type {Expression, JSXAttribute, JSXElement, Node, Program} from "oxc-parser";

import {visitNodes} from "../../check-kit/tree.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// JSX 속성
//
// element  속성이 있는 요소의 이름입니다. `motion.div`처럼 점으로 이은 이름도 그대로 적습니다.
// value    속성의 식입니다. 문자열을 바로 적은 속성은 그 문자열의 노드입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface Attribute {
	element: string;
	start: number;
	value: Expression;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 요소의 이름
//
// @desc     요소의 이름을 코드에 적힌 꼴의 글로 반환합니다.
// @example  (`<motion.div />`) → "motion.div"
// -----------------------------------------------------------------------------------------------------------------------------------------
const getElementName = (name: JSXElement["openingElement"]["name"]): string => {
	if (name.type === "JSXIdentifier") return name.name;
	if (name.type === "JSXMemberExpression") return `${getElementName(name.object)}.${name.property.name}`;

	return `${name.namespace.name}:${name.name.name}`;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 속성의 식
//
// @desc  값이 없거나 빈 식인 속성은 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findAttributeValue = (attribute: JSXAttribute): Expression | undefined => {
	if (attribute.value?.type === "Literal") return attribute.value;
	if (attribute.value?.type !== "JSXExpressionContainer" || attribute.value.expression.type === "JSXEmptyExpression") return undefined;

	return attribute.value.expression;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름이 같은 JSX 속성의 목록
//
// @desc  파일의 모든 요소에서 그 이름의 속성을 찾아 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listAttributes = (program: Program | undefined, name: string): Attribute[] => {
	const attributes: Attribute[] = [];

	visitNodes<Node>(program, (node) => {
		if (node.type !== "JSXElement") return;

		for (const attribute of node.openingElement.attributes) {
			if (attribute.type !== "JSXAttribute" || attribute.name.name !== name) continue;

			const value = findAttributeValue(attribute);

			if (value) attributes.push({element: getElementName(node.openingElement.name), start: attribute.start, value});
		}
	});

	return attributes;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 타입 표기를 제외한 식
//
// @desc  `as`, `satisfies`, `!`, `?.`를 감싼 노드를 벗긴 식을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const unwrapExpression = (node: Expression): Expression => {
	const isWrapper =
		node.type === "TSAsExpression" ||
		node.type === "TSSatisfiesExpression" ||
		node.type === "TSNonNullExpression" ||
		node.type === "ChainExpression";

	return isWrapper ? unwrapExpression(node.expression as Expression) : node;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// `className`이 되는 식의 목록
//
// @desc     함수를 전달한 속성은 함수가 반환하는 식을, 그 밖에는 속성의 식을 반환합니다.
// @example  (`({isActive}) => (isActive ? "a" : "b")`) → [삼항 연산자의 식]
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listResultExpressions = (value: Expression): Expression[] => {
	const node = unwrapExpression(value);
	if (node.type !== "ArrowFunctionExpression" && node.type !== "FunctionExpression") return [node];
	if (node.body && node.body.type !== "BlockStatement") return [node.body as Expression];

	const results: Expression[] = [];

	visitNodes<Node>(node.body, (child) => {
		if (child.type === "ReturnStatement" && child.argument) results.push(child.argument);
	});

	return results;
};
