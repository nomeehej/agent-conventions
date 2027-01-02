import type {CallExpression, Node} from "oxc-parser";

import {readName, readText} from "../../check-kit/match.ts";
import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {visitNodes} from "../../check-kit/tree.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 2.1 검사의 상수
//
// case_file      사례를 적는 테스트 파일입니다.
// case_name      사례 하나를 선언하는 함수의 이름입니다. `describe`, `step`, 훅은 제외합니다.
// table_name     표의 행마다 사례를 선언하는 함수의 이름입니다.
// step_name      단계 함수의 이름입니다.
// function_node  안의 `await`가 바로 실행되지 않는 함수입니다.
// aside          제목 끝에 덧붙인 괄호와 마침표입니다.
// last_hole      제목 끝에서 값을 채우는 자리입니다. 첫 번째 괄호는 행의 필드 이름입니다.
// hole           순서대로 값을 채우는 자리입니다.
// named_hole     이름이나 순서로 값을 채우는 자리입니다.
// joint          글과 끝의 자리를 잇는 기호와 빈칸입니다.
// korean         한글이 있는 글입니다.
// korean_end     마지막 글자가 한글인 글입니다.
// sentence_end   합쇼체 문장의 끝입니다.
// labeled        문장 뒤에 쌍점, 화살표, 줄표 같은 기호로 표식을 붙인 글입니다.
// english_start  영어 낱말로 시작하는 글입니다.
//
// @constraint  `…합니다: $name`처럼 문장 뒤에 붙인 표식은 위반으로 보지 않습니다.
// @constraint  영어 낱말로 시작하거나 라틴 글자가 한글보다 많은 글은 영어 제목일 수 있으므로 판단하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const case_file = /\.(?:test|spec)\.[cm]?tsx?$/;
const case_name = /^(?:test|it)(?:\.(?:skip|only|fixme|fail|fails|todo|concurrent|sequential))*$/;
const table_name = /^(?:test|it)(?:\.(?:skip|only|concurrent|sequential))*\.(?:each|for)$/;
const step_name = /^(?:Given|When|Then)$/;
const function_node = /^(?:ArrowFunctionExpression|FunctionExpression|FunctionDeclaration)$/;
const aside = /(?:\s*\([^()]*\)|[\s.!])+$/;
const last_hole = /(?:\$([A-Za-z_]\w*)|%[sdifjop])$/;
const hole = /%[sdifjop]/g;
const named_hole = /\$[A-Za-z_]\w*|%[sdifjop#]/g;
const joint = /[\s.:,=/|>→\-([{'"`]+$/;
const korean = /[가-힣]/;
const korean_end = /[가-힣]$/;
const sentence_end = /니(?:다|까)$/;
const labeled = /니(?:다|까)\.?\s*[:→,|/–-]/;
const english_start = /^[A-Za-z][a-z]+\s/;

const messages = {
	title: "테스트 제목은 조건과 결과를 `~합니다`, `~입니다`로 끝나는 문장으로 적습니다. 예: 목록이 비면 0을 반환합니다",
	setup: '준비와 실행 코드는 단계 함수 아래에 둡니다. 예: Given("빈 주문 목록을 열었습니다"); await page.goto("/orders");',
};

export const unseenExamples = ["01-incorrect", "03-incorrect", "05-incorrect", "07-incorrect"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 한국어 글의 판정
//
// @desc  영어 낱말로 시작하지 않고, 값을 채우는 자리를 제외한 글에서 한글이 라틴 글자보다 적지 않은 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isKorean = (text: string): boolean => {
	const words = text.replace(named_hole, "");
	if (english_start.test(words)) return false;

	return (words.match(/[가-힣]/g)?.length ?? 0) >= (words.match(/[A-Za-z]/g)?.length ?? 0);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 문장이 아닌 제목의 판정
//
// @desc  한국어 글에서 끝에 덧붙인 괄호와 마침표를 제외한 부분이 합쇼체가 아닌 한글로 끝나는 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isFragment = (text: string): boolean => {
	const end = text.replace(aside, "");
	if (labeled.test(end) || !isKorean(end)) return false;

	return korean_end.test(end) && !sentence_end.test(end);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 타입 단언을 벗긴 식
//
// @desc  `as const`와 `satisfies`를 제외한 식을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const unwrapType = (node: Node | undefined): Node | undefined =>
	node?.type === "TSAsExpression" || node?.type === "TSSatisfiesExpression" ? unwrapType(node.expression) : node;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 행에서 끝의 자리에 채우는 글 조회
//
// @desc     객체 행은 같은 이름의 필드를, 배열 행은 마지막 자리의 항목을 읽으며, 바로 적은 값이 아니면 undefined를 반환합니다.
// @example  ({name: "빈 목록"}, "name") → "빈 목록"
// -----------------------------------------------------------------------------------------------------------------------------------------
const readCell = (row: Node | undefined, field: string | undefined, order: number): Node | undefined => {
	if (field !== undefined) {
		const property =
			row?.type === "ObjectExpression"
				? row.properties.find((entry) => entry.type === "Property" && readName(entry.key) === field)
				: undefined;

		return property?.type === "Property" ? unwrapType(property.value) : undefined;
	}
	if (row?.type !== "ArrayExpression") return order === 0 ? row : undefined;

	const cell = row.elements[order];

	return cell && cell.type !== "SpreadElement" ? unwrapType(cell) : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 문장이 아닌 제목의 사례 판정
//
// @desc        제목이 값을 채우는 자리로 끝나면, 앞의 글이 문장이 아닌 경우에만 표의 값을 끝에 채워 확인합니다.
// @constraint  한국어 글 뒤에 수나 참과 거짓을 채운 제목은 문장이 아닙니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isBrokenTitle = (title: string, table: Node | undefined): boolean => {
	const found = last_hole.exec(title.replace(aside, ""));
	if (!found) return isFragment(title);

	const before = title.replace(aside, "").slice(0, found.index);
	const isSentence = labeled.test(before) || sentence_end.test(before.replace(joint, ""));
	if (isSentence || !isKorean(before) || table?.type !== "ArrayExpression") return false;

	const order = (title.match(hole)?.length ?? 1) - 1;

	return table.elements.some((row) => {
		const cell = row && row.type !== "SpreadElement" ? readCell(unwrapType(row), found[1], order) : undefined;
		if (cell?.type === "Literal" && (typeof cell.value === "number" || typeof cell.value === "boolean")) return korean.test(before);

		const text = readText(cell);

		return text !== undefined && isFragment(text);
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 제목의 글
//
// @desc  템플릿의 식은 값을 채우는 자리 `$value`로 바꿔 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readTitle = (node: Node | undefined): string | undefined =>
	node?.type === "TemplateLiteral" ? node.quasis.map((quasi) => quasi.value.cooked ?? "").join("$value") : readText(node);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 단계 앞에서 기다리는 문장
//
// @desc  사례의 본문에 단계가 있는 경우, 첫 단계보다 앞에서 `await`를 실행하는 문장을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listEarlyAwaits = (call: CallExpression): Node[] => {
	const callback = call.arguments.at(-1);
	const isCallback = callback?.type === "ArrowFunctionExpression" || callback?.type === "FunctionExpression";
	if (!isCallback || callback.body?.type !== "BlockStatement") return [];

	const statements = callback.body.body;
	const first = statements.findIndex(
		(statement) =>
			statement.type === "ExpressionStatement" &&
			statement.expression.type === "CallExpression" &&
			step_name.test(readName(statement.expression.callee)),
	);

	return statements.slice(0, Math.max(first, 0)).filter((statement) => {
		const awaits: number[] = [];
		const functions: Node[] = [];

		visitNodes<Node>(statement, (node) => {
			if (node.type === "AwaitExpression") awaits.push(node.start);
			if (function_node.test(node.type)) functions.push(node);
		});

		return awaits.some((at) => !functions.some((inner) => inner.start < at && at < inner.end));
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트 제목과 단계의 검사
//
// @desc     문장이 아닌 사례의 제목과, 첫 단계보다 앞에서 기다리는 문장을 위반으로 반환합니다.
// @caution  조건과 결과가 빠진 제목, 행동이 둘인 사례, 단계 주석은 모양으로 확실하지 않아 판단하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	if (!case_file.test(file.path)) return [];

	const faults: Fault[] = [];

	visitNodes<Node>(file.program, (node) => {
		if (node.type !== "CallExpression") return;

		const table = node.callee.type === "CallExpression" && table_name.test(readName(node.callee.callee)) ? node.callee : undefined;
		if (!table && !case_name.test(readName(node.callee))) return;

		const [first] = node.arguments;
		const title = first && first.type !== "SpreadElement" ? readTitle(first) : undefined;
		if (title === undefined) return;

		const [rows] = table?.arguments ?? [];

		if (isBrokenTitle(title, rows && rows.type !== "SpreadElement" ? unwrapType(rows) : undefined)) {
			faults.push({start: first?.start ?? node.start, message: messages.title});
		}
		faults.push(...listEarlyAwaits(node).map((statement) => ({start: statement.start, message: messages.setup})));
	});

	return faults;
};
