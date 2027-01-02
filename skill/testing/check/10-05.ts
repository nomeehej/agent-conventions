import type {Node} from "oxc-parser";

import {listImports, readName} from "../../check-kit/match.ts";
import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {visitNodes} from "../../check-kit/tree.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 10.5 검사의 상수
//
// case_file   사례를 적는 테스트 파일입니다.
// route_file  라우트 테스트의 파일 이름입니다. 조립한 앱의 `createApp`을 가져오는 파일도 라우트 테스트입니다.
// own_source  저장소 안의 모듈 경로입니다.
// request     요청의 본문을 읽는 대상의 이름입니다.
// matcher     본문을 값과 비교하는 단언의 이름입니다.
// spec_key    생성한 API 명세의 최상위 키입니다.
//
// @constraint  다른 서버의 응답을 읽는 테스트와 구분하려고 라우트 테스트만 검사합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const case_file = /\.(?:test|spec)\.[cm]?tsx?$/;
const route_file = /\.route\./;
const own_source = /^(?:\.|@\/|~\/)/;
const request = /^(?:r|R)eq(?:uest)?$|(?:Req|Request)$/;
const matcher = /^(?:toStrictEqual|toEqual|toMatchObject)$/;
const spec_key = /^(?:openapi|swagger|paths)$/;

const message =
	"응답 본문은 라우트의 스키마로 읽은 다음 비교합니다. 예: const body: unknown = await response.json(); apiErrorSchema.parse(body); expect(body)…";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 응답 본문을 읽는 식의 판정
//
// @desc  요청이 아닌 대상의 인자 없는 `json()` 호출이거나 그 호출을 기다리는 식인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isBody = (node: Node | undefined): boolean => {
	if (node?.type === "AwaitExpression" || node?.type === "ParenthesizedExpression") {
		return isBody(node.type === "AwaitExpression" ? node.argument : node.expression);
	}

	return (
		node?.type === "CallExpression" &&
		node.arguments.length === 0 &&
		node.callee.type === "MemberExpression" &&
		readName(node.callee.property) === "json" &&
		!request.test(readName(node.callee.object).split(".").at(-1) ?? "")
	);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 타입 단언으로 읽은 본문의 판정
//
// @desc  `json()`의 결과에 unknown이 아닌 타입을 단언한 식인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isAsserted = (node: Node | null | undefined): boolean =>
	node?.type === "TSAsExpression" && node.typeAnnotation.type !== "TSUnknownKeyword" && isBody(node.expression);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값이 시작하는 이름의 조회
//
// @desc  `order.items[0]`처럼 이어 읽은 식에서 처음 읽는 식을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readRoot = (node: Node | undefined): Node | undefined => {
	if (node?.type === "MemberExpression") return readRoot(node.object);
	if (node?.type === "ChainExpression" || node?.type === "TSNonNullExpression") return readRoot(node.expression);

	return node?.type === "ParenthesizedExpression" && node.expression.type !== "TSAsExpression" ? readRoot(node.expression) : node;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선언이 만드는 이름의 조회
//
// @desc  이름 하나나 객체를 나눠 받은 이름을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listBound = (pattern: Node): string[] => {
	if (pattern.type === "Identifier") return [pattern.name];
	if (pattern.type !== "ObjectPattern") return [];

	return pattern.properties.flatMap((property) => (property.type === "Property" ? listBound(property.value as Node) : []));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 단언한 본문을 비교하는 선언의 조회
//
// @desc        타입을 단언해 받은 값을 같은 블록의 `expect`에 넘긴 선언을 반환합니다.
// @constraint  준비에 쓸 값을 꺼내는 읽기는 응답 계약의 단언이 아니므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listCompared = (statements: Node[]): Node[] =>
	statements.flatMap((statement, index) => {
		const [declarator] = statement.type === "VariableDeclaration" ? statement.declarations : [];
		if (declarator === undefined || !isAsserted(declarator.init)) return [];

		const names = new Set(listBound(declarator.id as Node));
		let isExpected = false;

		visitNodes<Node>(statements.slice(index + 1), (node) => {
			if (node.type !== "CallExpression" || readName(node.callee) !== "expect") return;

			const root = readRoot(node.arguments[0] as Node);

			if (root?.type === "Identifier" && names.has(root.name)) isExpected = true;
		});

		return isExpected ? [statement] : [];
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 적은 값과의 비교 조회
//
// @desc        적은 객체나 배열과 비교하는 단언에서 `expect`에 넘긴 식을 반환합니다.
// @constraint  생성한 명세를 파일과 비교하는 단언은 스키마로 읽지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readCompared = (node: Node): Node | undefined => {
	if (node.type !== "CallExpression" || node.callee.type !== "MemberExpression") return undefined;
	if (!matcher.test(readName(node.callee.property))) return undefined;

	const [expected] = node.arguments as Node[];
	const isSpec =
		expected?.type === "ObjectExpression" &&
		expected.properties.some((property) => property.type === "Property" && spec_key.test(readName(property.key)));
	if (isSpec || (expected?.type !== "ObjectExpression" && expected?.type !== "ArrayExpression")) return undefined;

	let {object}: {object: Node} = node.callee;
	while (object.type === "MemberExpression" && readName(object.property) === "resolves") object = object.object;

	return object.type === "CallExpression" && readName(object.callee) === "expect" ? (object.arguments[0] as Node) : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 응답 본문 읽기의 검사
//
// @desc  라우트 테스트에서 본문을 스키마 없이 적은 값과 비교하거나, 타입 단언으로 읽어 비교한 곳을 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = ({path, source, program}) => {
	if (program === undefined || !case_file.test(path) || source.includes(".clone().json()")) return [];

	const isAssembled = listImports(program).some(({source, name}) => name === "createApp" && own_source.test(source));
	if (!route_file.test(path) && !isAssembled) return [];

	const faults: Fault[] = [];

	visitNodes<Node>(program, (node) => {
		if (node.type === "BlockStatement") faults.push(...listCompared(node.body as Node[]).map(({start}) => ({start, message})));
		if (node.type !== "CallExpression") return;

		if (isBody(readCompared(node))) faults.push({start: node.start, message});
		if (readName(node.callee) !== "expect") return;

		const root = readRoot(node.arguments[0] as Node);
		const asserted = root?.type === "ParenthesizedExpression" ? root.expression : root;

		if (isAsserted(asserted)) faults.push({start: node.start, message});
	});

	return faults;
};
