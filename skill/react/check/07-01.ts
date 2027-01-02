import type {JSXAttributeValue, Node} from "oxc-parser";

import type {CheckedFile} from "../../check-kit/parser.ts";
import type {RuleCheck} from "../../check-kit/rules.ts";
import {listNodes, unwrapExpression} from "./node.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 7.1 검사의 상수
//
// boundary_name  `Suspense` 경계의 태그 이름입니다.
// html_tag       소문자로 시작하는 HTML 태그의 이름입니다.
//
// @constraint  스켈레톤은 글이 없는 요소로 그리므로, 글만 담은 태그 하나와 문자열만 검사합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const boundary_name = /^(?:React\.)?Suspense$/;
const html_tag = /^[a-z]/;

const message = "Suspense의 fallback에는 ui의 공용 로딩이나 디자인이 정한 스켈레톤을 넣습니다. 예: <Suspense fallback={<Spinner />}>";

export const unseenExamples = ["01-incorrect"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 글의 판정
//
// @desc  빈 글이 아닌 글, 문자열, 템플릿, `t` 호출이면 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isWords = (child: Node): boolean => {
	if (child.type === "JSXText") return child.value.replaceAll("&nbsp;", "").trim() !== "";
	if (child.type === "Literal") return typeof child.value === "string" && child.value.trim() !== "";
	if (child.type === "TemplateLiteral") return child.quasis.some((quasi) => quasi.value.raw.trim() !== "");
	if (child.type === "JSXExpressionContainer") return isWords(unwrapExpression(child.expression as Node));

	return child.type === "CallExpression" && child.callee.type === "Identifier" && child.callee.name === "t";
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 빈자리의 판정
//
// @desc  공백, 빈 문자열, 주석만 담은 자리이면 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isBlank = (child: Node): boolean => {
	if (child.type === "JSXText") return !isWords(child);
	if (child.type !== "JSXExpressionContainer") return false;
	if (child.expression.type === "JSXEmptyExpression") return true;

	return child.expression.type === "Literal" && !isWords(child);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 글만 담은 대체 화면의 판정
//
// @desc  글이거나, 자식이 글뿐인 HTML 태그 하나인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isText = (value: JSXAttributeValue | Node | null): boolean => {
	if (value === null) return false;
	if (value.type === "JSXExpressionContainer") return isText(unwrapExpression(value.expression as Node));
	if (value.type !== "JSXElement") return isWords(value as Node);

	const {name} = value.openingElement;
	if (name.type !== "JSXIdentifier" || !html_tag.test(name.name)) return false;

	const children = (value.children as Node[]).filter((child) => !isBlank(child));

	return children.length > 0 && children.every(isWords);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 대체 화면의 검사
//
// @desc  `Suspense`의 `fallback`에 직접 적은 로딩 문구를 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) =>
	listNodes(file.program).flatMap((node) => {
		if (node.type !== "JSXOpeningElement" || !boundary_name.test(file.source.slice(node.name.start, node.name.end))) return [];

		return node.attributes.flatMap((attribute) => {
			const isFallback = attribute.type === "JSXAttribute" && attribute.name.type === "JSXIdentifier" && attribute.name.name === "fallback";

			return isFallback && isText(attribute.value) ? [{start: attribute.start, message}] : [];
		});
	});
