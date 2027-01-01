import type {AtRule, Node, Rule} from "postcss";

import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {listAncestors, listRules, parseStyle, splitSelectors, startOf} from "./style.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테마 분기 검사의 상수
//
// root_selector   토큰을 선언하는 최상위의 선택자입니다. `:root[data-theme="dark"]`, `:root:not([data-theme])`도 포함합니다.
// theme_query     시스템 테마를 확인하는 `@media`의 조건입니다.
// theme_selector  사용자가 정한 테마의 속성 선택자입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const root_selector = /^(?:(?::root|html|:host)(?::not\(\[data-theme[^\]]*\]\))?(?:\[[^\]]*\])*|(?:\[data-theme[^\]]*\])+)$/;
const theme_query = /prefers-color-scheme/;
const theme_selector = /\[data-theme(?=[\]=~|^$*\s])/;

const branch_message = "테마 분기는 토큰 파일의 `:root`에만 두고, 컴포넌트는 `var(--app-color-surface)`처럼 토큰만 씁니다";
const order_message = "`:root[data-theme]` 블록은 `@media (prefers-color-scheme: …)` 뒤에 둡니다";
const scheme_message = "테마를 바꾸는 토큰 파일에는 `:root { color-scheme: light; }`처럼 `color-scheme`을 선언합니다";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 예제로 확인하지 않는 묶음
//
// @constraint  Incorrect 2의 그림자는 프로젝트의 테마 지원 여부를 알아야 판단할 수 있어, 파일 하나로는 확인하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const unseenExamples = ["03-incorrect"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 토큰만 바꾸는 선택자의 판정
//
// @desc  선택자 목록의 모든 선택자가 최상위 선택자인 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isRootOnly = (node: Node): boolean => splitSelectors((node as Rule).selector).every((selector) => root_selector.test(selector));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 시스템 테마 조건의 판정
//
// @desc  `prefers-color-scheme`을 확인하는 `@media`인 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isThemeMedia = (node: Node): boolean => {
	const atRule = node as AtRule;

	return node.type === "atrule" && atRule.name === "media" && theme_query.test(atRule.params);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테마 전환 검사
//
// @desc  토큰이 아닌 스타일의 테마 분기, 시스템 테마보다 앞에 둔 사용자 테마, `color-scheme`이 없는 테마를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const root = parseStyle(file);
	if (root === undefined) return [];

	const faults = new Map<number, Fault>();
	const addFault = (node: Node, message: string) => {
		faults.set(startOf(node), {start: startOf(node), message});
	};
	const branches: Node[] = [];
	const themedRules = listRules(root).filter((rule) => theme_selector.test(rule.selector));
	let lastThemeMedia = 0;

	root.walkAtRules("media", (atRule) => {
		if (!isThemeMedia(atRule)) return;

		const outer = listAncestors(atRule).filter((node) => node.type === "rule");
		const inner = atRule.nodes?.filter((node) => node.type === "rule") ?? [];

		lastThemeMedia = startOf(atRule);
		branches.push(atRule);

		if (!outer.every(isRootOnly) || !inner.every(isRootOnly)) addFault(atRule, branch_message);
	});

	for (const rule of themedRules) {
		if (listAncestors(rule).some(isThemeMedia)) continue;

		branches.push(rule);

		if (!isRootOnly(rule)) addFault(rule, branch_message);
		else if (startOf(rule) < lastThemeMedia) addFault(rule, order_message);
	}

	const [first] = branches;
	let isSchemed = false;

	root.walkDecls("color-scheme", () => {
		isSchemed = true;
	});

	const isTokenFile = [...faults.values()].every((fault) => fault.message !== branch_message);

	const isBased = listRules(root).some((rule) => rule.selector.trim() === ":root" && rule.parent?.type === "root");

	if (first && isBased && isTokenFile && !isSchemed) addFault(first, scheme_message);

	return [...faults.values()];
};
