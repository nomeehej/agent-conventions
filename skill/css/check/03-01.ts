import type {Argument, Expression} from "oxc-parser";

import type {RuleCheck} from "../../check-kit/rules.ts";
import {listAttributes, listResultExpressions, unwrapExpression} from "./class-name.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 클래스 조합 검사의 상수
//
// base_rank      `clsx()`에서 수정자가 아닌 클래스의 차례입니다.
// modifier_rank  수정자의 차례입니다.
// given_rank     받은 `className`의 차례입니다.
// combiner       클래스를 조합하는 함수의 이름입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const base_rank = 0;
const modifier_rank = 1;
const given_rank = 2;
const combiner = /^(?:clsx|cn|cx|classnames|classNames)$/;
const message =
	'`className`은 `clsx("a__root", isOn && "a__root--on", props.className)`의 차례로 적습니다. `+`, `join()`, 삼항은 쓰지 않습니다';

// -----------------------------------------------------------------------------------------------------------------------------------------
// `join()`과 `concat()`의 판정
//
// @desc  문자열을 잇는 메서드의 호출인 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isJoinCall = (node: Expression): boolean =>
	node.type === "CallExpression" &&
	node.callee.type === "MemberExpression" &&
	node.callee.property.type === "Identifier" &&
	["join", "concat"].includes(node.callee.property.name);

// -----------------------------------------------------------------------------------------------------------------------------------------
// `clsx()` 인자의 조합 판정
//
// @desc     `+`, `join()`, 삼항 연산자나 값을 끼운 템플릿으로 클래스를 조합하거나 선택하는 경우, 참을 반환합니다.
// @caution  `tooltip__root--${…}`처럼 값에 이름을 붙인 템플릿은 3.7이 확인하므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isCombined = (argument: Argument): boolean => {
	if (argument.type === "SpreadElement") return false;

	const node = unwrapExpression(argument);
	if (node.type === "ConditionalExpression" || (node.type === "BinaryExpression" && node.operator === "+") || isJoinCall(node)) return true;
	if (node.type === "TemplateLiteral") return node.expressions.length > 0 && node.quasis.every((quasi) => !/--|__/.test(quasi.value.raw));
	if (node.type === "LogicalExpression") return node.operator === "&&" ? isCombined(node.right) : [node.left, node.right].some(isCombined);
	if (node.type === "ArrayExpression") return node.elements.some((element) => element !== null && isCombined(element));

	return false;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// `clsx()` 인자의 차례 값
//
// @desc  기본 클래스, 수정자, 받은 `className`의 차례 값을 반환하며, 알 수 없는 인자는 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findRank = (argument: Argument): number | undefined => {
	if (argument.type === "SpreadElement") return undefined;

	const node = unwrapExpression(argument);
	if (node.type === "Literal" && typeof node.value === "string") return node.value.includes("--") ? modifier_rank : base_rank;
	if (node.type === "LogicalExpression" && node.operator === "&&") {
		return findRank(node.right) === modifier_rank ? modifier_rank : undefined;
	}

	const name = node.type === "MemberExpression" && node.property.type === "Identifier" ? node.property : node;

	return name.type === "Identifier" && name.name === "className" ? given_rank : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// `clsx()` 인자의 차례 판정
//
// @desc        받은 `className`이 마지막이 아니거나, 수정자가 첫 기본 클래스보다 앞에 있는 경우, 참을 반환합니다.
// @constraint  수정자 뒤에 적은 다른 요소의 클래스는 3.1이 차례를 정하지 않으므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isMisordered = (ranks: number[]): boolean => {
	const given = ranks.indexOf(given_rank);
	const modifier = ranks.indexOf(modifier_rank);
	const isGivenEarly = given >= 0 && ranks.slice(given).some((rank) => rank !== given_rank);

	return isGivenEarly || (modifier >= 0 && ranks.indexOf(base_rank) > modifier && !ranks.slice(0, modifier).includes(base_rank));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// `clsx()` 없이 적은 클래스의 판정
//
// @desc     문자열, 템플릿, `+`, 삼항 연산자, `join()`처럼 클래스를 바로 적거나 조합한 식인 경우, 참을 반환합니다.
// @caution  변수와 프롭을 그대로 넘긴 식은 만드는 위치를 알 수 없으므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isWrittenDirectly = (expression: Expression): boolean => {
	const node = unwrapExpression(expression);
	if (node.type === "Literal") return typeof node.value === "string";
	if (node.type === "TemplateLiteral" || node.type === "ConditionalExpression" || isJoinCall(node)) return true;
	if (node.type === "BinaryExpression") return node.operator === "+";
	if (node.type === "LogicalExpression") return [node.left, node.right].some(isWrittenDirectly);

	return false;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 틀린 `className` 식의 판정
//
// @desc  `clsx()` 없이 적거나 조합한 식이거나, 조합이나 차례가 틀린 `clsx()`인 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isWrongClass = (expression: Expression): boolean => {
	const node = unwrapExpression(expression);
	const isCombiner = node.type === "CallExpression" && node.callee.type === "Identifier" && combiner.test(node.callee.name);
	if (!isCombiner) return isWrittenDirectly(node);

	const ranks = node.arguments.map(findRank).filter((rank) => rank !== undefined);

	return node.arguments.some(isCombined) || isMisordered(ranks);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// `clsx()`를 사용한 클래스 조합 검사
//
// @desc  `clsx()` 없이 적거나 조합한 `className`과, 조합이나 차례가 틀린 `clsx()`의 속성을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) =>
	listAttributes(file.program, "className")
		.filter((attribute) => listResultExpressions(attribute.value).some(isWrongClass))
		.map((attribute) => ({start: attribute.start, message}));
