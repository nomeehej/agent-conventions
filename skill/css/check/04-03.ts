import type {RuleCheck} from "../../check-kit/rules.ts";
import {listClassNames, listRules, parseStyle, splitSelectors, startOf} from "./style.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선택자 묶음 검사의 상수
//
// pseudo_element  의사 요소입니다. 한 클래스의 의사 요소만 다른 묶음은 클래스를 묶은 것이 아닙니다.
// group_function  선택자 여럿을 하나로 묶는 함수의 시작입니다.
// inner_group     안에 다른 괄호가 없는 괄호나 대괄호입니다.
// grouped_target  `:is()`에서 클래스, `&`, 상태를 지정한 인자입니다. 요소 이름만 적은 인자는 맞지 않습니다.
// combinator      선택자의 마지막 대상 앞을 나누는 결합자입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const pseudo_element = /::[\w-]+(?:\([^()]*\))?|:(?:before|after)\b/g;
const group_function = /:(?:is|where|-moz-any|-webkit-any)\(/g;
const inner_group = /\([^()]*\)|\[[^[\]]*\]/g;
const grouped_target = /^\s*[[&:.]|\./;
const combinator = /[\s>+~]+/;
const message = "클래스를 `,`나 `:is()`로 묶지 않습니다. `.a__x, .a__y {}` 대신 `.a__x {}`와 `.a__y {}`에 선언을 각각 적습니다";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선택자의 마지막 대상
//
// @desc     괄호와 대괄호의 내용을 비운 뒤, 마지막 결합자 뒤의 선택자를 반환합니다.
// @example  ("& .a__x:has(> b)") → ".a__x:has"
// -----------------------------------------------------------------------------------------------------------------------------------------
const getSubject = (selector: string): string => {
	const emptied = selector.replace(inner_group, "");
	if (emptied !== selector) return getSubject(emptied);

	return selector.trim().split(combinator).at(-1) ?? "";
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 쉼표로 묶은 클래스의 판정
//
// @desc  대상이 클래스나 `&`인 선택자가 있고 의사 요소 말고도 다른 곳이 있는 목록인 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isClassList = (selectors: string[]): boolean => {
	if (selectors.length < 2 || new Set(selectors.map((selector) => selector.replace(pseudo_element, ""))).size === 1) return false;

	return selectors.some((selector) => {
		const subject = getSubject(selector);

		return subject.includes("&") || listClassNames(subject).length > 0;
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// `:is()`의 인자
//
// @desc  함수의 여는 괄호 뒤에서 짝이 맞는 닫는 괄호까지를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readArguments = (selector: string, start: number): string => {
	let depth = 1;
	const closer = [...selector.slice(start).matchAll(/[()]/g)].find((bracket) => {
		depth += bracket[0] === "(" ? 1 : -1;

		return depth === 0;
	});

	return selector.slice(start, start + (closer?.index ?? 0));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// `:is()`로 묶은 클래스의 판정
//
// @desc  `:is()`나 `:where()`에 선택자를 둘 이상 적고 그 안에 클래스, `&`, 상태가 있는 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const hasClassGroup = (selector: string): boolean =>
	[...selector.matchAll(group_function)].some((found) => {
		const grouped = splitSelectors(readArguments(selector, found.index + found[0].length));

		return grouped.length > 1 && grouped.some((item) => grouped_target.test(item));
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 클래스 묶음 검사
//
// @desc  공통 선언을 위해 클래스를 `,`나 `:is()`로 묶은 블록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const root = parseStyle(file);
	if (root === undefined) return [];

	return listRules(root)
		.filter((rule) => isClassList(splitSelectors(rule.selector)) || hasClassGroup(rule.selector))
		.map((rule) => ({start: startOf(rule), message}));
};
