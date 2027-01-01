import type {Node} from "oxc-parser";

import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {listNodes, readCalleeName, unwrapExpression} from "./node.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 쿼리와 뮤테이션 바인딩의 기준
//
// generated_query  생성된 조회 훅입니다. `useGet`으로 시작하거나 `Suspense`로 끝납니다.
// raw_query        react-query의 조회 훅입니다.
// combined_query   여러 쿼리를 합치는 훅입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const generated_query = /^useGet[A-Z]|^use(?!Suspense(?:Infinite)?Quer)[A-Z]\w*Suspense(?:Infinite)?$/;
const raw_query = /^use(?:Suspense)?(?:Infinite)?Query$/;
const combined_query = /^use(?:Suspense)?Queries$/;

type Call = Extract<Node, {type: "CallExpression"}>;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 훅 호출을 받은 바인딩
//
// name  바인딩의 이름입니다.
// hook  호출한 훅의 이름입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Binding {
	name: string;
	start: number;
	hook: string;
	call: Call;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 객체 인자의 속성 판정
//
// @desc  호출의 첫 인자가 key 속성을 가진 객체인지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const hasOption = (call: Call, key: string): boolean =>
	call.arguments[0]?.type === "ObjectExpression" &&
	call.arguments[0].properties.some(
		(property) => property.type === "Property" && property.key.type === "Identifier" && property.key.name === key,
	);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 훅 이름의 낱말을 모두 가졌는지 판정
//
// @desc     expected의 낱말이 name에 같은 차례로 있는지 확인합니다.
// @example  ("responseDraftList", "responseList") → true
// -----------------------------------------------------------------------------------------------------------------------------------------
const hasAllWords = (name: string, expected: string): boolean => {
	const splitWords = (text: string): string[] => text.match(/[A-Z]?[a-z0-9]+|[A-Z]+(?![a-z])/g) ?? [];
	const words = splitWords(name);

	return splitWords(expected).reduce((from, word) => (from < 0 ? from : words.indexOf(word, from) + 1 || -1), 0) >= 0;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 바인딩 이름의 판정
//
// @desc        바인딩 이름이 훅에서 만든 이름과 다른 경우, 문구를 반환합니다.
// @constraint  같은 훅을 두 번 이상 호출한 파일에서는 만든 이름의 낱말을 모두 두고 더한 말을 허용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readFault = ({name, hook, call}: Binding, isMutation: boolean, isRepeated: boolean): string | undefined => {
	if (combined_query.test(hook)) {
		const isSuspense = hook.includes("Suspense") && hasOption(call, "combine");
		const isNamed = name.startsWith("response") && (!isSuspense || name.endsWith("Suspense"));

		return isNamed
			? undefined
			: `\`${name}\` 대신 response + 결과 이름으로 짓습니다. 예: responseProductSummary${isSuspense ? "Suspense" : ""}`;
	}
	if (raw_query.test(hook)) {
		return name.startsWith("response") ? undefined : `\`${name}\` 대신 response…로 짓습니다. 예: responseProductList`;
	}
	if (hook === "useMutation") {
		return name.startsWith("mutation") ? undefined : `\`${name}\` 대신 mutation…으로 짓습니다. 예: mutationProductRemove`;
	}

	const isQuery = generated_query.test(hook);
	if (!isQuery && !isMutation) return undefined;

	const expected = isQuery ? `response${hook.replace(/^use(?:Get(?=[A-Z]))?/, "")}` : `mutation${hook.slice("use".length)}`;
	if (name === expected) return undefined;
	if (isRepeated) {
		const isKept = name.startsWith(isQuery ? "response" : "mutation") && hasAllWords(name, expected);

		return isKept ? undefined : `\`${name}\`: \`${expected}\`의 낱말을 모두 두고, 같은 훅을 여러 번 부르면 구분하는 말을 더합니다`;
	}

	return `\`${name}\` 대신 \`${expected}\`: 훅 이름의 use${isQuery ? "(useGet)를 response" : "를 mutation"}로 바꿔 짓습니다`;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 쿼리와 뮤테이션 바인딩 이름의 검사
//
// @desc        조회, 뮤테이션 훅의 결과를 받은 이름이 규칙과 다른 위치를 반환합니다.
// @constraint  이름으로 알 수 없는 훅은 `mutate`를 부르거나 `mutation` 옵션을 전달한 경우에만 뮤테이션으로 처리합니다.
// @constraint  결과를 그대로 반환하는 바인딩은 훅을 감싸는 함수의 값이므로 확인하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const nodes = listNodes(file.program);
	const mutated = new Set(
		nodes.flatMap((node) =>
			node.type === "MemberExpression" &&
			node.property.type === "Identifier" &&
			/^mutate(?:Async)?$/.test(node.property.name) &&
			node.object.type === "Identifier"
				? [node.object.name]
				: [],
		),
	);
	const bindings = nodes.flatMap((node): Binding[] => {
		if (node.type !== "VariableDeclarator" || node.id.type !== "Identifier" || node.init === null) return [];

		const call = unwrapExpression(node.init);
		const hook = readCalleeName(call) ?? "";

		return call.type === "CallExpression" && /^use[A-Z]/.test(hook) ? [{name: node.id.name, start: node.id.start, hook, call}] : [];
	});

	const returned = new Set(
		nodes.flatMap((node) => (node.type === "ReturnStatement" && node.argument?.type === "Identifier" ? [node.argument.name] : [])),
	);

	return bindings.flatMap((binding): Fault[] => {
		if (returned.has(binding.name)) return [];

		const isMutation = mutated.has(binding.name) || hasOption(binding.call, "mutation");
		const isRepeated = bindings.filter((item) => item.hook === binding.hook).length > 1;
		const message = readFault(binding, isMutation, isRepeated);

		return message === undefined ? [] : [{start: binding.start, message}];
	});
};
