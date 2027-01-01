import type {Expression, ObjectPropertyKind} from "oxc-parser";

import type {RuleCheck} from "../../check-kit/rules.ts";
import {listAttributes, unwrapExpression} from "./class-name.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 인라인 스타일 검사의 상수
//
// dom_element   소문자 이름의 DOM 요소입니다. 컴포넌트의 `style`은 CSS가 아닌 값을 받을 수 있어 검사하지 않습니다.
// harness_file  테스트와 story 파일입니다. 감싼 요소의 `style`은 측정 조건일 수 있어 검사하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const dom_element = /^[a-z][a-z0-9-]*$/;
const harness_file = /\.(?:test|spec|stories)\.[jt]sx?$/;
const message =
	'`style`에 속성을 적지 않고 스타일시트의 클래스와 수정자로 옮깁니다. 실행 중 값만 `style={{"--a-x": x} as CSSProperties}`로 넘깁니다';

// -----------------------------------------------------------------------------------------------------------------------------------------
// CSS 변수가 아닌 속성의 판정
//
// @desc     이름이 `--`로 시작하지 않는 속성인 경우, 참을 반환합니다.
// @caution  펼친 객체와 실행해야 이름을 알 수 있는 키는 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isDeclaration = (property: ObjectPropertyKind): boolean => {
	if (property.type === "SpreadElement") return false;

	const key = property.key;
	if (key.type === "Literal") return !String(key.value).startsWith("--");
	if (key.type === "TemplateLiteral") return !key.quasis[0]?.value.raw.startsWith("--");

	return !property.computed;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 속성을 적은 객체의 판정
//
// @desc  식의 객체 리터럴에 CSS 변수가 아닌 속성이 있는 경우, 참을 반환하며 조건식은 갈래를 모두 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const hasDeclaration = (expression: Expression): boolean => {
	const node = unwrapExpression(expression);
	if (node.type === "ObjectExpression") return node.properties.some(isDeclaration);
	if (node.type === "ConditionalExpression") return [node.consequent, node.alternate].some(hasDeclaration);
	if (node.type === "LogicalExpression") return [node.left, node.right].some(hasDeclaration);

	return false;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 인라인 `style` 검사
//
// @desc  `style`에 객체를 적어 CSS 속성을 선언한 위치를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	if (harness_file.test(file.path)) return [];

	return listAttributes(file.program, "style")
		.filter((attribute) => dom_element.test(attribute.element) && hasDeclaration(attribute.value))
		.map((attribute) => ({start: attribute.start, message}));
};
