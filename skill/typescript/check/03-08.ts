import type {Node, Statement} from "oxc-parser";

import {readName} from "../../check-kit/match.ts";
import type {CheckedFile} from "../../check-kit/parser.ts";
import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {isFunction, isTestFile, listNodes} from "./syntax.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 3.8 검사의 상수
//
// hook_name       훅의 이름입니다. 훅의 결과는 정해진 위치에서 받습니다.
// varying_text    시각, 난수, 저장소처럼 호출마다 값이 달라지는 식입니다.
// returned_value  반환하는 자리에 적어도 타입 확인이 같은 초기값의 종류입니다. 객체와 배열 리터럴은 제외합니다.
// chained_value   괄호 없이 메서드를 이어 부를 수 있는 초기값의 종류입니다.
//
// @constraint  한 번 읽는 값을 바로 다음 문장에서 반환하거나 메서드로 잇는 모양만 검사합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const hook_name = /^use(?:[A-Z0-9]|$)/;
const varying_text =
	/\b(?:new Date|Date\.now|dayjs\(\)|Temporal\.Now|Math\.random|performance\.|crypto\.|localStorage|sessionStorage|random[A-Z]\w*|nanoid)/;
const returned_value = /^(?:CallExpression|ChainExpression|NewExpression|TemplateLiteral|BinaryExpression|UnaryExpression)$/;
const chained_value = /^(?:CallExpression|NewExpression)$/;

const message =
	"한 번 읽고 바로 다음 문장에서 반환하거나 잇는 값은 이름 없이 그 자리에 씁니다. 예: return loans.filter(isOpen).map(readTitle);";

export const unseenExamples = ["01-incorrect", "03-incorrect"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 메서드를 바로 부르는 이름 조회
//
// @desc     식의 맨 앞에서 메서드를 부르는 이름을 반환합니다.
// @example  (open.map(readTitle).toSorted()) → "open"
// -----------------------------------------------------------------------------------------------------------------------------------------
const readCalledHead = (node: Node): string => {
	if (node.type === "ChainExpression") return readCalledHead(node.expression);
	if (node.type === "AwaitExpression") return readCalledHead(node.argument);
	if (node.type === "MemberExpression") return node.computed ? "" : readCalledHead(node.object);
	if (node.type !== "CallExpression" || node.callee.type !== "MemberExpression") return "";

	return node.callee.object.type === "Identifier" ? node.callee.object.name : readCalledHead(node.callee.object);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 문장이 먼저 계산하는 식 조회
//
// @desc  반환, 선언 하나, 식 문장의 식을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readLeading = (statement: Statement): Node | undefined => {
	if (statement.type === "ReturnStatement") return statement.argument ?? undefined;
	if (statement.type === "ExpressionStatement") return statement.expression;
	if (statement.type !== "VariableDeclaration" || statement.declarations.length !== 1) return undefined;

	return statement.declarations[0]?.init ?? undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 변수를 읽는 횟수
//
// @desc        범위 안에서 그 이름을 읽는 자리의 수를 반환합니다.
// @constraint  점 뒤의 필드 이름과 객체의 키는 이름이 같아도 변수가 아닙니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const countReads = (scope: Node, name: string): number => {
	const nodes = listNodes(scope);
	const labels = new Set<unknown>(
		nodes.flatMap((node): unknown[] => {
			if (node.type === "MemberExpression") return node.computed ? [] : [node.property];
			if (node.type === "VariableDeclarator") return [node.id];
			if (node.type === "Property") return node.shorthand || node.computed ? [] : [node.key];

			return node.type === "TSPropertySignature" ? [node.key] : [];
		}),
	);

	const isRead = (node: Node): boolean => (node.type === "Identifier" || node.type === "JSXIdentifier") && node.name === name;

	return nodes.filter((node) => isRead(node) && !labels.has(node)).length;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름이 필요한 값의 확인
//
// @desc        값을 만드는 식에 await, 훅, 여러 항의 판정, 달라지는 값이 있는 경우 참을 반환합니다.
// @constraint  콜백 안의 식은 그 값의 판정이 아니므로 보지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const needsName = (value: Node, source: string): boolean => {
	const nodes = listNodes(value);
	const callbacks = nodes.filter(isFunction);
	const own = nodes.filter((node) => !callbacks.some((callback) => callback.start <= node.start && node.end <= callback.end));

	return (
		varying_text.test(source.slice(value.start, value.end)) ||
		own.some((node) => {
			if (node.type === "AwaitExpression" || node.type === "YieldExpression" || node.type === "LogicalExpression") return true;
			if (node.type !== "CallExpression") return false;

			return hook_name.test(readName(node.callee.type === "MemberExpression" ? node.callee.property : node.callee));
		})
	);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름 없이 쓸 수 있는 선언의 확인
//
// @desc        바로 다음 문장에서만 읽으며, 그 문장이 값을 반환하거나 메서드로 잇는 경우 참을 반환합니다.
// @constraint  타입을 적은 선언은 타입 확인을 겸하므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isInlinable = (params: {declaration: Statement; next: Statement; block: Node; source: string}): boolean => {
	const {declaration} = params;
	if (declaration.type !== "VariableDeclaration" || declaration.kind !== "const" || declaration.declarations.length !== 1) return false;

	const [declarator] = declaration.declarations;
	if (!declarator?.init || declarator.id.type !== "Identifier" || declarator.id.typeAnnotation) return false;
	if (needsName(declarator.init, params.source)) return false;

	const leading = readLeading(params.next);
	if (!leading) return false;

	const {name} = declarator.id;
	const isReturned = params.next.type === "ReturnStatement" && leading.type === "Identifier" && leading.name === name;
	const isBare = declarator.init.type === "NewExpression" && params.source[declarator.init.end - 1] !== ")";
	const isChained = chained_value.test(declarator.init.type) && !isBare && readCalledHead(leading) === name;

	return ((isReturned && returned_value.test(declarator.init.type)) || isChained) && countReads(params.block, name) === 1;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 지역 변수의 검사
//
// @desc  함수 안에서 한 번만 읽고 바로 다음 문장에서 반환하거나 잇는 `const`를 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	if (isTestFile(file.path)) return [];

	const blocks = new Set(
		listNodes(file.program)
			.filter(isFunction)
			.flatMap(listNodes)
			.filter((node) => node.type === "BlockStatement"),
	);

	return [...blocks].flatMap((block): Fault[] => {
		const statements = block.type === "BlockStatement" ? (block.body as Statement[]) : [];

		return statements.flatMap((declaration, index) => {
			const next = statements[index + 1];
			if (!next || !isInlinable({declaration, next, block, source: file.source})) return [];

			return [{start: declaration.start, message}];
		});
	});
};
