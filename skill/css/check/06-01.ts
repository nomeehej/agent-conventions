import type {AtRule, ChildNode, Container} from "postcss";

import type {RuleCheck} from "../../check-kit/rules.ts";
import {listAncestors, parseStyle, startOf} from "./style.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 브레이크포인트 위치 검사의 상수
//
// size_query    화면의 너비나 높이를 확인하는 `@media`의 조건입니다. 테마, 움직임, 인쇄의 조건은 해당하지 않습니다.
// wrapper_rule  클래스 블록을 감싸는 at-rule의 이름입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const size_query = /\b(?:min-|max-)?(?:device-)?(?:width|height)\b/;
const wrapper_rule = /^(?:layer|supports|container)$/;

const nested_message = "브레이크포인트를 클래스 블록 안에 두지 않고, 파일 맨 아래의 `@media (width < 1024px) { .a__x {} }`로 옮깁니다";
const order_message = "브레이크포인트 `@media`는 모든 클래스 블록보다 아래, 파일 맨 아래에 둡니다";
const repeat_message = "같은 조건의 `@media`는 파일 맨 아래의 블록 하나로 모읍니다";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 브레이크포인트의 판정
//
// @desc  화면의 크기를 확인하는 `@media`인 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isBreakpoint = (node: ChildNode): node is AtRule => node.type === "atrule" && node.name === "media" && size_query.test(node.params);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 클래스 블록이 있는 노드의 판정
//
// @desc  스타일 규칙이거나 `@layer`, `@supports`, `@container` 안에 스타일 규칙이 있는 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const hasClassBlock = (node: ChildNode): boolean =>
	node.type === "rule" || (node.type === "atrule" && wrapper_rule.test(node.name) && (node.nodes?.some(hasClassBlock) ?? false));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 브레이크포인트 위치 검사
//
// @desc  클래스 블록 안의 브레이크포인트, 뒤에 클래스 블록이 있는 브레이크포인트, 조건이 반복된 브레이크포인트를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const root = parseStyle(file);
	if (root === undefined) return [];

	const faults: {start: number; message: string}[] = [];
	const checkOrder = (container: Container) => {
		const nodes = container.nodes ?? [];
		const lastBlock = nodes.findLastIndex(hasClassBlock);
		const conditions = new Set<string>();

		nodes.forEach((node, index) => {
			if (node.type === "atrule" && wrapper_rule.test(node.name)) checkOrder(node);

			if (!isBreakpoint(node)) return;

			const condition = node.params.replace(/\s+/g, "");

			if (index < lastBlock) faults.push({start: startOf(node), message: order_message});
			else if (conditions.has(condition)) faults.push({start: startOf(node), message: repeat_message});

			conditions.add(condition);
		});
	};

	root.walkAtRules("media", (atRule) => {
		if (isBreakpoint(atRule) && listAncestors(atRule).some((node) => node.type === "rule")) {
			faults.push({start: startOf(atRule), message: nested_message});
		}
	});
	checkOrder(root);

	return faults;
};
