import type {Node} from "oxc-parser";

import {readMethod} from "../../check-kit/match.ts";
import type {CheckedFile} from "../../check-kit/parser.ts";
import type {RuleCheck} from "../../check-kit/rules.ts";
import {listNodes} from "./syntax.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 4.7 검사의 상수
//
// moment_module  쓰지 않는 날짜 라이브러리의 이름입니다.
// locale_method  Date를 실행 환경의 형식으로 적는 메서드입니다.
// date_token     날짜 형식 문자열의 자리 표시입니다.
// escaped_text   dayjs의 형식에서 글자 그대로 적는 구간입니다.
// other_letter   날짜 형식의 자리 표시와 ISO 표기에 없는 영문자입니다.
// fixed_time     시각과 오프셋을 모두 적어 실행 환경에 따라 달라지지 않는 시각의 글입니다.
// compared_time  크기를 비교하는 연산자입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const moment_module = /^moment(?:-timezone)?(?:\/|$)/;
const locale_method = /^toLocale(?:Date|Time)String$/;
const date_token = /YY|MM|DD|dd|HH|hh|mm:|:ss|(?:^|[^A-Za-z%\\])[MDHh](?![A-Za-z])/;
const escaped_text = /\[[^\]]*\]/g;
const other_letter = /[^YMDdHhmsSZAaQoWwkKxXTE\P{L}\p{Script=Hangul}]/u;
const fixed_time = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/;
const compared_time = /^(?:<|<=|>|>=|===|!==|==|!=)$/;

const compare_message = "getTime을 비교하지 않고 dayjs의 isBefore, isAfter, isSame을 씁니다. 예: dayjs(startedAt).isBefore(endedAt)";
const parse_message = "new Date와 Date.parse 대신 dayjs를 씁니다. 예: dayjs(order.orderedAt), Date가 필요한 계약에는 .toDate()";
const locale_message = "toLocaleDateString 대신 dayjs의 format을 씁니다. 예: dayjs(order.orderedAt).format(date_display_format)";
const moment_message = 'moment 대신 dayjs를 씁니다. 예: import dayjs from "dayjs";';
const arithmetic_message =
	'밀리초를 계산해 new Date에 넘기지 않고 dayjs의 add, subtract를 씁니다. 예: dayjs(issuedAt).add(1, "hour").toDate()';
const format_message = '날짜 형식은 상수로 둡니다. 예: const date_display_format = "YYYY.MM.DD"; … format(date_display_format)';

// -----------------------------------------------------------------------------------------------------------------------------------------
// 글로 적은 날짜 형식의 확인
//
// @desc        날짜의 자리 표시가 있는 글 리터럴인 경우 참을 반환합니다.
// @constraint  자리 표시가 아닌 영문자가 있는 글은 SQL 문장처럼 날짜 형식이 아닌 글입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isFormatText = (node: Node | undefined): boolean => {
	if (node?.type !== "Literal" || typeof node.value !== "string") return false;

	const text = node.value.replace(escaped_text, "");

	return date_token.test(text) && !other_letter.test(text);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 글을 이은 식의 판정
//
// @desc  더하거나 빼는 항에 글 리터럴이 있는 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isTextOperand = (node: Node): boolean => {
	if (node.type === "TemplateLiteral") return true;
	if (node.type === "BinaryExpression") return isTextOperand(node.left as Node) || isTextOperand(node.right);

	return node.type === "Literal" && typeof node.value === "string";
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// new Date에 넘긴 값의 위반 문구 조회
//
// @desc        글을 넘기면 파싱의 문구를, 더하거나 뺀 값을 넘기면 계산의 문구를 반환합니다.
// @constraint  이름이나 호출의 결과는 글인지 숫자인지 구문으로 알 수 없으므로 제외합니다.
// @constraint  시각과 오프셋을 모두 적은 글은 입력의 해석이 아니라 고정한 시각이므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readArgumentMessage = (node: Node): string | undefined => {
	if (node.type === "TemplateLiteral") {
		const isFixed = node.expressions.length === 0 && fixed_time.test(node.quasis[0]?.value.raw ?? "");

		return isFixed ? undefined : parse_message;
	}
	if (node.type === "Literal") return typeof node.value === "string" && !fixed_time.test(node.value) ? parse_message : undefined;
	if (node.type !== "BinaryExpression" || (node.operator !== "+" && node.operator !== "-")) return undefined;

	return isTextOperand(node) ? parse_message : arithmetic_message;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 날짜 코드의 위반 문구 조회
//
// @desc        문자열의 파싱, 실행 환경의 형식, moment, 글로 적은 형식인 경우 문구를 반환합니다.
// @constraint  인자가 없는 new Date와 연, 월, 일을 나눠 받는 new Date는 검사하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readMessage = (node: Node): string | undefined => {
	if (node.type === "ImportDeclaration") return moment_module.test(node.source.value) ? moment_message : undefined;
	if (node.type === "NewExpression") {
		const [only] = node.arguments;
		const isDate = node.callee.type === "Identifier" && node.callee.name === "Date" && node.arguments.length === 1;

		return isDate ? readArgumentMessage(only as Node) : undefined;
	}
	if (node.type === "BinaryExpression" && compared_time.test(node.operator)) {
		const isTime = [node.left as Node, node.right].every((side) => readMethod(side) === "getTime");

		return isTime ? compare_message : undefined;
	}
	if (node.type !== "CallExpression") return undefined;

	const method = readMethod(node);
	if (locale_method.test(method)) return locale_message;
	if (node.callee.type === "MemberExpression" && node.callee.object.type === "Identifier" && node.callee.object.name === "Date") {
		const [text] = node.arguments;
		const isFixed = text?.type === "Literal" && typeof text.value === "string" && fixed_time.test(text.value);

		return method === "parse" && !isFixed ? parse_message : undefined;
	}

	const isZoned =
		node.callee.type === "MemberExpression" && node.callee.object.type === "Identifier" && node.callee.object.name === "dayjs";
	const isDayjs = (node.callee.type === "Identifier" && node.callee.name === "dayjs") || (isZoned && (method === "tz" || method === "utc"));
	const formats = [method === "format" ? node.arguments[0] : undefined, isDayjs ? node.arguments[1] : undefined];

	return formats.some((format) => isFormatText(format as Node | undefined)) ? format_message : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이 검사가 볼 수 없는 예제
//
// unseenExamples  정규식이 날짜의 검증에 쓰이는지는 구문으로 알 수 없습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const unseenExamples = ["03-incorrect"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 날짜 처리의 검사
//
// @desc  dayjs를 사용하지 않는 날짜 코드와 글로 적은 날짜 형식을 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) =>
	listNodes(file.program).flatMap((node) => {
		const message = readMessage(node);

		return message ? [{start: node.start, message}] : [];
	});
