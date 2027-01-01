import type {Expression, Node} from "oxc-parser";

import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {visitNodes} from "../../check-kit/tree.ts";
import {listAttributes} from "./class-name.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름 조립 검사의 상수
//
// class_part     우리 클래스의 구분 기호입니다. `className` 안에서 값을 붙인 낱말에 있으면 클래스의 조립입니다.
// open_modifier  `block__element--` 뒤에 값을 붙이는 조립입니다. `className` 밖의 글에서는 이 형식만 확인합니다.
// harness_file   테스트 파일입니다. 단언과 선택자의 글은 `className` 밖에서 확인하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const class_part = /--|__/;
const open_modifier = /[a-z][a-zA-Z0-9]*__[a-zA-Z0-9]+--$/;
const whitespace = /\s/;
const harness_file = /\.(?:test|spec)\.[jt]sx?$/;
const message = '클래스 이름에 값을 끼우지 않고 `tone === "positive" && "a__rate--positive"`처럼 값마다 한 줄씩 적습니다';

// -----------------------------------------------------------------------------------------------------------------------------------------
// `+`의 이음새에 있는 글
//
// @desc     `+`를 따라 한쪽 끝의 항까지 내려가, 문자열이면 반환합니다.
// @caution  재귀로 모든 항을 모으면, 항이 수천 개인 식에서 호출 스택이 초과됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findEdgeText = (node: Expression, side: "left" | "right"): string | undefined => {
	let edge = node;

	while (edge.type === "BinaryExpression" && edge.operator === "+") edge = edge[side] as Expression;

	return edge.type === "Literal" && typeof edge.value === "string" ? edge.value : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름을 조립한 글의 조각
//
// @desc     템플릿과 `+`에서 값과 붙어 있는 낱말을 값마다 반환합니다.
// @example  (`a__root--${tone} b`) → ["a__root--"]
// -----------------------------------------------------------------------------------------------------------------------------------------
const listJoinedNames = (node: Node): string[] => {
	const getHead = (text: string) => text.split(whitespace)[0] ?? "";
	const getTail = (text: string) => text.split(whitespace).at(-1) ?? "";

	if (node.type === "TemplateLiteral") {
		return node.expressions.map(
			(_expression, index) => `${getTail(node.quasis[index]?.value.raw ?? "")}${getHead(node.quasis[index + 1]?.value.raw ?? "")}`,
		);
	}
	if (node.type !== "BinaryExpression" || node.operator !== "+") return [];

	const before = findEdgeText(node.left as Expression, "right");
	const after = findEdgeText(node.right, "left");
	if ((before === undefined) === (after === undefined)) return [];

	return [before === undefined ? getHead(after ?? "") : getTail(before)];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 클래스 이름 조립 검사
//
// @desc        `className`에서 우리 클래스에 값을 붙인 식과, 그 밖에서 `블록__요소--` 뒤에 값을 붙인 식을 반환합니다.
// @constraint  라이브러리의 클래스에 값을 붙인 `language-${lang}`은 수정자가 아니므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const faults = new Map<number, Fault>();
	const addFaults = (root: unknown, isJoined: (name: string) => boolean) => {
		visitNodes<Node>(root, (node) => {
			if (listJoinedNames(node).some(isJoined)) faults.set(node.start, {start: node.start, message});
		});
	};

	for (const attribute of listAttributes(file.program, "className")) addFaults(attribute.value, (name) => class_part.test(name));

	if (!harness_file.test(file.path)) addFaults(file.program, (name) => open_modifier.test(name));

	return [...faults.values()];
};
