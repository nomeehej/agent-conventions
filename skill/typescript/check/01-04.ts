import type {Node, ObjectExpression} from "oxc-parser";

import {readName} from "../../check-kit/match.ts";
import type {CheckedFile} from "../../check-kit/parser.ts";
import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {listNodes} from "./syntax.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 1.4 검사의 상수
//
// query_calls       쿼리의 옵션을 인자로 받는 TanStack Query의 함수와 `QueryClient`의 메서드입니다.
// queries_calls     옵션의 배열을 받는 TanStack Query의 함수입니다.
// mutation_calls    뮤테이션의 옵션을 인자로 받는 TanStack Query의 함수입니다.
// mutate_methods    두 번째 인자로 결과의 콜백을 받는 뮤테이션의 메서드입니다.
// mutation_binding  뮤테이션의 바인딩 이름입니다. 2.1이 정합니다.
// result_callbacks  뮤테이션의 결과를 매개변수로 받는 콜백의 이름입니다.
//
// @constraint  매개변수의 수는 라이브러리의 판마다 다르므로, 하나도 적지 않은 콜백만 검사합니다.
// @constraint  타입이나 호출이 계약을 정하는 객체의 콜백은 이름만으로 알 수 없으므로 검사하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const query_calls =
	/^(?:useQuery|useSuspenseQuery|useInfiniteQuery|useSuspenseInfiniteQuery|queryOptions|infiniteQueryOptions|(?:fetch|prefetch|ensure)(?:Infinite)?Query(?:Data)?)$/;
const queries_calls = /^use(?:Suspense)?Queries$/;
const mutation_calls = /^(?:useMutation|mutationOptions)$/;
const mutate_methods = /^(?:mutate|mutateAsync)$/;
const mutation_binding = /^mutation(?:[A-Z]|$)/;
const result_callbacks = /^(?:onSuccess|onError|onSettled)$/;
const message = [
	"콜백의 매개변수는 쓰지 않아도 모두 적고 _를 붙입니다. 예: queryFn: (_context), mutationFn: (_variables),",
	"onSuccess: (_data, _variables, _onMutateResult, _context), onError: (_error, _variables, _onMutateResult, _context),",
	"onSettled: (_data, _error, _variables, _onMutateResult, _context)",
].join(" ");

export const unseenExamples = ["01-incorrect", "03-incorrect"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 옵션 객체를 받은 호출의 종류
//
// options   옵션으로 적은 객체 리터럴입니다.
// isMutate  `mutate`의 두 번째 인자인 경우입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Options {
	options: ObjectExpression;
	isQuery: boolean;
	isMutation: boolean;
	isMutate: boolean;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 호출에 넘긴 옵션 객체의 조회
//
// @desc  쿼리, 뮤테이션, `mutate`의 호출에 객체 리터럴로 넘긴 옵션을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listCallOptions = (node: Node): Options[] => {
	if (node.type !== "CallExpression") return [];

	const {callee} = node;
	const name = callee.type === "Identifier" ? callee.name : "";
	const method = callee.type === "MemberExpression" && callee.property.type === "Identifier" ? callee.property.name : "";
	const owner = callee.type === "MemberExpression" && callee.object.type === "Identifier" ? callee.object.name : "";
	const isMutate = mutate_methods.test(method) && mutation_binding.test(owner);
	const kind = {isQuery: query_calls.test(name) || query_calls.test(method), isMutation: mutation_calls.test(name), isMutate};
	const options = node.arguments[kind.isMutate ? 1 : 0];
	if (!Object.values(kind).includes(true) || options?.type !== "ObjectExpression") return [];

	return [{options, ...kind}];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 타입이 정해지는 자리의 목록 조회
//
// @desc  호출의 인자, JSX의 식, 대입한 값, satisfies와 as의 식, 타입을 적은 선언과 기본값, 반환 타입을 적은 함수를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listTyped = (node: Node): Node[] => {
	if (node.type === "CallExpression" || node.type === "NewExpression") return node.arguments as Node[];
	if (node.type === "TSSatisfiesExpression" || node.type === "TSAsExpression") return [node];
	if (node.type === "JSXExpressionContainer" || node.type === "AssignmentExpression") return [node];
	if (node.type === "AssignmentPattern") return "typeAnnotation" in node.left && node.left.typeAnnotation ? [node] : [];
	if (node.type === "VariableDeclarator") return node.id.type === "Identifier" && node.id.typeAnnotation ? [node] : [];
	if (node.type === "PropertyDefinition") return node.typeAnnotation ? [node] : [];

	return "returnType" in node && node.returnType ? [node] : [];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 매개변수가 없는 콜백의 조회
//
// @desc  객체의 속성 가운데 이름이 조건에 맞고 매개변수를 하나도 적지 않은 함수의 위반을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listBare = (object: ObjectExpression, isContract: (name: string) => boolean): Fault[] =>
	object.properties.flatMap((property) => {
		if (property.type !== "Property" || property.key.type !== "Identifier" || !isContract(property.key.name)) return [];

		const {value} = property;
		const isFunction = value.type === "ArrowFunctionExpression" || value.type === "FunctionExpression";

		return isFunction && value.params.length === 0 ? [{start: property.start, message}] : [];
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 콜백 매개변수의 검사
//
// @desc  TanStack Query의 콜백 가운데 계약의 매개변수를 하나도 적지 않은 것을 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	const nodes = listNodes(file.program);
	const typed = nodes.flatMap(listTyped);
	const queried = nodes.filter((node) => node.type === "CallExpression" && queries_calls.test(readName(node.callee)));
	const isInside = (ranges: Node[], node: Node): boolean => ranges.some((range) => range.start <= node.start && node.end <= range.end);
	const keyed = nodes.flatMap((node) => {
		if (node.type !== "ObjectExpression" || (!isInside(queried, node) && isInside(typed, node))) return [];

		const hasKey = node.properties.some(
			(property) => property.type === "Property" && property.key.type === "Identifier" && property.key.name === "queryKey",
		);

		return hasKey ? listBare(node, (name) => name === "queryFn") : [];
	});
	const passed = nodes
		.flatMap(listCallOptions)
		.flatMap(({options, isQuery, isMutation, isMutate}) =>
			listBare(
				options,
				(name) =>
					(isQuery && name === "queryFn") ||
					(isMutation && name === "mutationFn") ||
					((isMutation || isMutate) && result_callbacks.test(name)),
			),
		);

	return [...new Map([...keyed, ...passed].map((fault) => [fault.start, fault])).values()];
};
