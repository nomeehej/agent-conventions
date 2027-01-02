import type {Node} from "oxc-parser";

import {walkTree} from "../../check-kit/tree.ts";
import type {CheckedFile} from "../../check-kit/parser.ts";
import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {isFunction, listChildren, listNodes, readsVariable, readWriteTarget} from "./syntax.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 3.7 검사의 상수
//
// iterating_method  콜백을 그 자리에서 실행하는 배열 메서드입니다. 콜백 안의 누적도 바깥 함수의 조립입니다.
// fills_array       배열에 항목을 더하는 메서드입니다.
// takes_array       배열에서 항목을 꺼내는 메서드입니다. 꺼내는 배열은 스택이나 대기열입니다.
// copies_array      새 배열을 돌려주는 메서드입니다.
// loop_statement    반복문입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const iterating_method = /^(?:forEach|map|filter|reduce|reduceRight|flatMap|some|every|find|findIndex|sort|toSorted)$/;
const fills_array = /^(?:push|unshift)$/;
const takes_array = /^(?:pop|shift|splice)$/;
const copies_array = /^(?:slice|concat|filter|map|flatMap|toSorted|toReversed|split)$/;
const loop_statement = /^(?:For|ForOf|ForIn|While|DoWhile)Statement$/;

const ternary_message = '삼항을 겹치지 않고 조건마다 return하는 함수로 씁니다. 예: if (order.isCancelled) return "취소";';
const let_message =
	"넓은 범위의 let을 다시 대입하지 않고 const 하나로 만들며, 갈래가 셋 이상이면 return하는 함수로 씁니다. 예: const total = sumBy(lines, (line) => line.amount);";
const push_message = "push로 채우지 않고 한 번에 만듭니다. 예: const ids = orders.map((order) => order.id); 조건부 항목은 filter";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함수나 파일의 맨 위에 선언한 누적 후보
//
// name     선언한 이름입니다.
// isArray  배열로 만든 const인지 나타냅니다. 아닌 경우에는 let입니다.
// scope    선언이 있는 함수의 본문이나 파일입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Candidate {
	name: string;
	isArray: boolean;
	scope: Node;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 누적 후보를 선언하는 범위 조회
//
// @desc  파일과 중괄호 본문이 있는 함수의 본문을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readScope = (node: Node): Node | undefined => {
	if (node.type === "Program") return node;
	if (!isFunction(node) || !("body" in node)) return undefined;

	return node.body && "type" in node.body && node.body.type === "BlockStatement" ? node.body : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 누적 후보의 목록 조회
//
// @desc  함수의 본문이나 파일 바로 아래에서 선언한 let과 배열 리터럴이나 다른 배열의 복사본을 받은 변수를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listCandidates = (node: Node): Candidate[] => {
	const scope = readScope(node);
	if (scope === undefined || !("body" in scope)) return [];

	return (scope.body as Node[])
		.map((statement) => (statement.type === "ExportNamedDeclaration" ? (statement.declaration as Node | null) : statement))
		.flatMap((statement) => (statement?.type === "VariableDeclaration" ? statement.declarations.map((item) => ({statement, item})) : []))
		.flatMap((declared) => {
			if (declared.item.id.type !== "Identifier") return [];

			const value = declared.item.init?.type === "TSAsExpression" ? declared.item.init.expression : declared.item.init;
			const isNewArray = value?.type === "NewExpression" && value.callee.type === "Identifier" && value.callee.name === "Array";
			const isCopy =
				value?.type === "CallExpression" &&
				value.callee.type === "MemberExpression" &&
				value.callee.property.type === "Identifier" &&
				(copies_array.test(value.callee.property.name) ||
					(value.callee.property.name === "from" && value.callee.object.type === "Identifier" && value.callee.object.name === "Array"));
			const isArray = value?.type === "ArrayExpression" || isNewArray || isCopy;
			if (declared.statement.kind !== "let" && !isArray) return [];

			return [{name: declared.item.id.name, isArray, scope}];
		});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 같은 흐름에서 실행되는 노드의 목록 조회
//
// @desc        범위 안의 노드를 반환하되, 반복 메서드의 콜백이 아닌 안쪽 함수는 들어가지 않습니다.
// @constraint  안쪽 함수가 값을 바꾸는 것은 상태의 보관이며, 값의 조립이 아닙니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listFlowNodes = (scope: Node, callbacks: Set<Node>): Node[] => {
	const nodes: Node[] = [];

	walkTree(scope, (node) => {
		nodes.push(node);

		return listChildren(node).filter((child) => !isFunction(child) || callbacks.has(child));
	});

	return nodes;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 식 안의 삼항 조회
//
// @desc        식과 그 안의 식 가운데 삼항을 반환합니다.
// @constraint  안쪽 함수의 삼항은 그 함수가 반환하는 값이므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listTernaries = (root: Node): Node[] => listFlowNodes(root, new Set()).filter((node) => node.type === "ConditionalExpression");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 겹친 삼항의 조회
//
// @desc        조건이나 갈래에 다른 삼항이 겹친 삼항을 위반으로 반환합니다.
// @constraint  조건이나 갈래가 삼항이거나 삼항을 끼워 넣은 템플릿인 경우, 겹친 것으로 처리합니다.
// @constraint  템플릿의 `${…}` 하나에 쓴 삼항은 다른 식으로 감싼 삼항도 겹친 것으로 처리합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listNestedTernaries = (nodes: Node[]): Fault[] => {
	const inTemplate = new Set(
		nodes.flatMap((node) => (node.type === "TemplateLiteral" ? (node.expressions as Node[]).flatMap(listTernaries) : [])),
	);
	const holdsTernary = (part: Node): boolean =>
		part.type === "ConditionalExpression" ||
		(part.type === "TemplateLiteral" && (part.expressions as Node[]).some((expression) => listTernaries(expression).length > 0));

	return nodes
		.filter((node) => node.type === "ConditionalExpression")
		.filter((node) => {
			const parts: Node[] = [node.test, node.consequent, node.alternate];

			return parts.some((part) => holdsTernary(part) || (inTemplate.has(node) && listTernaries(part).length > 0));
		})
		.map((node) => ({start: node.start, message: ternary_message}));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 배열을 바꾸는 호출의 확인
//
// @desc  노드가 이름이 name인 배열의 method에 맞는 메서드를 호출하는 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const changesArray = (node: Node, name: string, method: RegExp): boolean =>
	node.type === "CallExpression" &&
	node.callee.type === "MemberExpression" &&
	node.callee.object.type === "Identifier" &&
	node.callee.object.name === name &&
	node.callee.property.type === "Identifier" &&
	method.test(node.callee.property.name);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 누적 노드의 이름 확인
//
// @desc  노드가 후보의 값을 다시 대입하거나 배열에 항목을 더하는 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const fills = (node: Node, candidate: Candidate): boolean => {
	if (candidate.isArray && changesArray(node, candidate.name, fills_array)) return true;

	const target = readWriteTarget(node);

	return target?.type === "Identifier" && target.name === candidate.name;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 반복을 이끄는 값의 확인
//
// @desc        while과 for의 조건에서 읽거나, 반복하는 대상인 이름인 경우 참을 반환합니다.
// @constraint  할 일 목록과 쪽 번호처럼 반복을 이어 가는 값은 조립하는 값이 아닙니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const drivesLoop = (node: Node, name: string): boolean => {
	const read = (() => {
		if (node.type === "WhileStatement" || node.type === "DoWhileStatement") return node.test;
		if (node.type === "ForStatement") return node.test;

		return node.type === "ForOfStatement" ? node.right : undefined;
	})();

	return read ? readsVariable(read, name) : false;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 순서대로 기다리는 반복의 목록 조회
//
// @desc        본문에서 await하는 반복문을 반환합니다.
// @constraint  앞의 결과를 기다린 뒤에 다음 항목을 실행하는 반복은 map 하나로 바꿀 수 없습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listAwaitingLoops = (nodes: Node[]): Node[] =>
	nodes.filter((node) => {
		if (node.type === "ForOfStatement" && node.await) return true;

		return loop_statement.test(node.type) && listNodes(node).some((child) => child.type === "AwaitExpression");
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 콜백과 함께 쓰는 값의 확인
//
// @desc        채우는 위치보다 앞에서 만든 안쪽 함수가 그 이름을 읽는 경우 참을 반환합니다.
// @constraint  mock처럼 나중에 실행되는 함수가 읽는 값을 바꾸는 것은 상태의 변경입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isShared = (candidate: Candidate, callbacks: Set<Node>, filled: Node): boolean =>
	listNodes(candidate.scope)
		.filter((node) => isFunction(node) && !callbacks.has(node) && node.end < filled.start)
		.some((body) => readsVariable(body, candidate.name));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 후보를 채우는 위반 조회
//
// @desc        후보를 채우는 첫 위치를 위반으로 반환합니다.
// @constraint  안쪽에서 같은 이름을 다시 선언한 후보는 어느 값을 바꾸는지 알 수 없어 제외합니다.
// @constraint  await하는 반복 안의 누적, 앞의 콜백이 읽는 값, 항목을 꺼내기도 하는 배열은 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listFillFaults = (candidate: Candidate, callbacks: Set<Node>): Fault[] => {
	const nodes = listFlowNodes(candidate.scope, callbacks);
	const declarations = nodes.filter(
		(node) => node.type === "VariableDeclarator" && node.id.type === "Identifier" && node.id.name === candidate.name,
	);
	if (declarations.length > 1 || nodes.some((node) => drivesLoop(node, candidate.name))) return [];
	if (nodes.some((node) => changesArray(node, candidate.name, takes_array))) return [];

	const loops = listAwaitingLoops(nodes);
	const found = nodes.find((node) => fills(node, candidate) && !loops.some((loop) => loop.start < node.start && node.end <= loop.end));
	if (!found || isShared(candidate, callbacks, found)) return [];

	return [{start: found.start, message: changesArray(found, candidate.name, fills_array) ? push_message : let_message}];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 넓은 범위의 명령형 조립 검사
//
// @desc  겹친 삼항과 맨 위 변수를 채우는 첫 위치를 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	const nodes = listNodes(file.program);
	const callbacks = new Set(
		nodes.flatMap((node) => {
			if (node.type !== "CallExpression" || node.callee.type !== "MemberExpression") return [];

			const isIterating = node.callee.property.type === "Identifier" && iterating_method.test(node.callee.property.name);

			return isIterating ? (node.arguments as Node[]) : [];
		}),
	);
	const fillings = nodes.flatMap(listCandidates).flatMap((candidate) => listFillFaults(candidate, callbacks));

	return [...listNestedTernaries(nodes), ...fillings];
};
