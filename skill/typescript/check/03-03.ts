import type {ArrowFunctionExpression, Directive, Expression, Node, Statement} from "oxc-parser";

import type {CheckedFile} from "../../check-kit/parser.ts";
import type {RuleCheck} from "../../check-kit/rules.ts";
import {isFunction, isTestFile, listNodes} from "./syntax.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 3.3 검사의 상수
//
// flat_statement   함수의 본문에서 풀어 적어도 흐름이 같은 문장입니다. 마지막 문장은 `return`도 허용합니다.
// shaped_node      함수로 두어야 할 수 있는 모양입니다.
// simple_argument  풀어 적을 때 이름을 새로 만들지 않고 옮길 수 있는 인자입니다.
// control_node     풀어 적은 코드의 깊이를 하나씩 더하는 블록입니다.
// varying_name     부를 때마다 값이 달라지는 식에 쓰는 이름입니다.
// depth_max        풀어 적은 코드가 겹칠 수 있는 콜백과 블록의 수입니다.
// hook_name        훅의 이름입니다. 훅을 두는 곳은 프레임워크 규칙이 정합니다.
//
// @constraint  분기, 반복, 중간 반환, 타입 가드, 제네릭, 재귀, JSX는 함수가 필요할 수 있어 판단하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const flat_statement = /^(?:VariableDeclaration|ExpressionStatement)$/;
const shaped_node =
	/^(?:IfStatement|SwitchStatement|ForStatement|ForOfStatement|ForInStatement|WhileStatement|DoWhileStatement|TryStatement|ThrowStatement|JSXElement|JSXFragment)$/;
const simple_argument = /^(?:Identifier|Literal|TemplateLiteral|MemberExpression)$/;

const control_node =
	/^(?:IfStatement|SwitchStatement|ForStatement|ForOfStatement|ForInStatement|WhileStatement|DoWhileStatement|TryStatement)$/;
const varying_name = /^(?:Date|dayjs|now|Temporal|performance|crypto|localStorage|sessionStorage|random\w*|nanoid)$/;
const depth_max = 4;
const hook_name = /^use[A-Z]/;

const message =
	"한 번만 부르는 함수는 본문을 부르는 자리에 적습니다. 예: const countRows = () => rows.length; → const count = rows.length;";

export const unseenExamples = ["01-incorrect", "03-incorrect", "05-incorrect"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 풀어 적을 수 있는 함수의 판정
//
// @desc  매개변수가 이름뿐이고 본문이 분기 없이 이어지는 화살표 함수인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isFlat = (fn: ArrowFunctionExpression): boolean => {
	if (fn.typeParameters || fn.returnType?.typeAnnotation.type === "TSTypePredicate") return false;
	if (fn.params.some((param) => param.type !== "Identifier")) return false;

	const nodes = listNodes(fn.body);
	const ternaries = nodes.filter((node) => node.type === "ConditionalExpression");
	const isNested = ternaries.some((outer) =>
		ternaries.some((inner) => inner !== outer && outer.start <= inner.start && inner.end <= outer.end),
	);
	const callbacks = nodes.filter(isFunction);
	const own = nodes.filter((node) => !callbacks.some((callback) => callback.start <= node.start && node.end <= callback.end));
	if (isNested || own.some((node) => shaped_node.test(node.type))) return false;
	if (nodes.some((node) => node.type === "VariableDeclaration" && node.kind.endsWith("using"))) return false;
	if (fn.body.type !== "BlockStatement") return true;

	const statements = fn.body.body;

	return statements.every(
		(statement, index) =>
			!("directive" in statement && statement.directive) &&
			(flat_statement.test(statement.type) || (statement.type === "ReturnStatement" && index === statements.length - 1)),
	);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 문장의 값 조회
//
// @desc  식 문장의 식, 선언 하나의 값, 반환값을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readValue = (statement: Statement): Expression | null | undefined => {
	if (statement.type === "ExpressionStatement") return statement.expression;
	if (statement.type === "ReturnStatement") return statement.argument;

	return statement.type === "VariableDeclaration" && statement.declarations.length === 1 ? statement.declarations[0]?.init : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 문장이 그대로 부르는 호출 조회
//
// @desc  문장의 식, 선언의 값, 반환값이 호출이거나 호출을 기다리는 식인 경우, 그 호출과 기다리는지를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readCall = (statement: Statement | Directive) => {
	const value = readValue(statement as Statement);
	const call = value?.type === "AwaitExpression" ? value.argument : value;

	return call?.type === "CallExpression" ? {call, isAwaited: value?.type === "AwaitExpression"} : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름을 읽는 자리의 조회
//
// @desc        범위 안에서 선언의 이름을 제외하고 그 이름을 읽는 자리를 반환합니다.
// @constraint  점 뒤의 필드 이름과 객체의 키는 이름이 같아도 읽는 자리가 아닙니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listReads = (nodes: Node[], name: string): Node[] => {
	const labels = new Set<unknown>(
		nodes.flatMap((node): unknown[] => {
			if (node.type === "MemberExpression") return node.computed ? [] : [node.property];
			if (node.type === "VariableDeclarator") return [node.id];

			return node.type === "Property" && !node.computed && !node.shorthand ? [node.key] : [];
		}),
	);

	return nodes.filter((node) => (node.type === "Identifier" || node.type === "JSXIdentifier") && node.name === name && !labels.has(node));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일 최상위의 함수 본문 조회
//
// @desc  내보내거나 내보내지 않는 최상위 화살표 함수의 블록 본문을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listTopBodies = (statements: (Statement | Directive)[]) =>
	statements.flatMap((statement) => {
		const declared = statement.type === "ExportNamedDeclaration" ? statement.declaration : statement;
		if (declared?.type !== "VariableDeclaration") return [];

		return declared.declarations.flatMap(({init}) =>
			init?.type === "ArrowFunctionExpression" && init.body.type === "BlockStatement"
				? [{block: init.body as Node, statements: init.body.body as (Statement | Directive)[]}]
				: [],
		);
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 풀어 적은 코드의 깊이
//
// @desc  부르는 블록을 감싼 콜백과 블록의 수에, 함수의 본문에서 겹친 콜백과 블록의 수를 더해 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const countDepth = (all: Node[], block: Node | undefined, body: Node): number => {
	const countAround = (nodes: Node[], inner: Node) => nodes.filter((node) => node.start <= inner.start && inner.end <= node.end).length;
	const outer = block
		? countAround(all.filter(isFunction), block) -
			1 +
			countAround(
				all.filter((node) => control_node.test(node.type)),
				block,
			)
		: 0;
	const levels = listNodes(body).filter((node) => isFunction(node) || control_node.test(node.type));

	return outer + Math.max(0, ...levels.map((level) => countAround(levels, level)));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값이 달라지거나 비동기 작업 뒤에 읽는 계산의 판정
//
// @desc  인자 없이 값을 돌려주는 함수가 달라지는 값을 읽거나, 부르기 전의 문장에 `await`가 있는 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isLateValue = (fn: ArrowFunctionExpression, between: (Statement | Directive)[], caller: Statement | Directive): boolean => {
	if (fn.params.length > 0 || caller.type === "ExpressionStatement") return false;

	const isVarying = listNodes(fn.body).some((node) => node.type === "Identifier" && varying_name.test(node.name));

	return isVarying || between.some((statement) => listNodes(statement).some((node) => node.type === "AwaitExpression"));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선언을 찾는 곳
//
// all          파일의 모든 노드입니다.
// statements   함수를 선언한 문장의 목록입니다.
// nodes        이름을 읽는 범위의 노드입니다.
// listCallers  선언의 차례를 받아 부를 수 있는 블록과 그 문장을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface SingleUseParams {
	all: Node[];
	statements: (Statement | Directive)[];
	nodes: Node[];
	listCallers: (index: number) => {block: Node | undefined; statements: (Statement | Directive)[]}[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 한 번만 부르는 함수의 선언 조회
//
// @desc     선언한 곳의 문장 가운데, 한 번만 읽고 그 읽는 곳이 부르는 문장 그대로인 함수의 선언을 반환합니다.
// @caution  선언 앞에서 부르는 지역 함수는 풀어 적을 수 없으므로, 선언 뒤의 문장만 부르는 곳으로 전달합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listSingleUses = (params: SingleUseParams): Statement[] =>
	params.statements.flatMap((statement, index) => {
		if (statement.type !== "VariableDeclaration" || statement.declarations.length !== 1) return [];

		const [declared] = statement.declarations;
		if (declared?.id.type !== "Identifier" || declared.id.typeAnnotation || declared.init?.type !== "ArrowFunctionExpression") return [];
		if (hook_name.test(declared.id.name)) return [];

		const fn = declared.init;
		const reads = listReads(params.nodes, declared.id.name);
		const used = params
			.listCallers(index)
			.flatMap((callers) =>
				callers.statements.flatMap((caller, order) => {
					const found = readCall(caller);
					const between = callers.statements.slice(0, order);

					return found ? [{...found, caller, between, block: callers.block}] : [];
				}),
			)
			.find(({call}) => reads.length === 1 && call.callee === reads[0]);
		if (!used || (fn.async && !used.isAwaited) || !isFlat(fn)) return [];
		if (isLateValue(fn, used.between, used.caller) || countDepth(params.all, used.block, fn.body) > depth_max) return [];

		return used.call.arguments.every((argument) => simple_argument.test(argument.type)) ? [statement] : [];
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 한 번만 부르는 함수 검사
//
// @desc        분기가 없고 한 번만 부르는 지역 함수와 파일 최상위의 보조 함수를 위반으로 반환합니다.
// @constraint  콜백 안, 조건 안, 다른 식의 일부로 부르는 함수는 풀어 적는 모양이 하나가 아니므로 판단하지 않습니다.
// @constraint  풀어 적어도 깊어지지 않도록, 파일 최상위의 함수는 다른 최상위 함수의 본문에서 바로 부르는 경우만 판단합니다.
// @constraint  기다리지 않고 부르는 비동기 함수는 함수가 필요하므로, 기다려 부르는 경우만 판단합니다.
// @constraint  풀어 적어 네 단계를 넘거나, 훅이거나, 지시문과 `using`이 있거나, 값을 늦게 읽어야 하는 함수는 제외합니다.
// @constraint  테스트 파일의 최상위 함수는 도우미로 두는 것이 테스트 규칙이므로 판단하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	if (!file.program) return [];

	const {body} = file.program;
	const all = listNodes(file.program);
	const top = isTestFile(file.path) ? [] : listSingleUses({all, statements: body, nodes: all, listCallers: () => listTopBodies(body)});
	const local = all.filter(isFunction).flatMap((owner) => {
		const block = "body" in owner ? (owner.body as Node | null) : null;
		if (block?.type !== "BlockStatement") return [];

		const listCallers = (index: number) => [{block, statements: block.body.slice(index + 1)}];

		return listSingleUses({all, statements: block.body, nodes: listNodes(block), listCallers});
	});

	return [...top, ...local].map((statement) => ({start: statement.start, message}));
};
