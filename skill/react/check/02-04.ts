import type {Node} from "oxc-parser";

import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {isFunctionNode, listNodes, readCalleeName, readRootName, readSourceRoot, unwrapExpression} from "./node.ts";
import {listImports} from "./source.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 출처를 유지하는 이름의 기준
//
// origin_name   이름만으로 응답과 뮤테이션인 바인딩입니다.
// query_hook    결과를 구조분해하면 안 되는 조회, 뮤테이션 훅입니다.
// store_hook    스토어 훅입니다. React의 `useSyncExternalStore`는 스토어 훅이 아닙니다.
// mutation_key  뮤테이션의 결과에만 있는 속성입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const origin_name = /^(?:response|mutation)[A-Z]/;
const query_hook = /^use(?:Suspense)?(?:Infinite)?Quer(?:y|ies)$|^useMutation$|^useGet[A-Z]|^use[A-Z]\w*Suspense(?:Infinite)?$/;
const store_hook = /^use(?!SyncExternal|External)[A-Z]\w*Store$/;
const mutation_key = /^mutate(?:Async)?$/;
const store_example = "const permissionStore = usePermissionStore()";

type Declarator = Extract<Node, {type: "VariableDeclarator"}>;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 원본 이름의 수집
//
// @desc  파일의 선언에서, 구조분해와 별칭 없이 읽어야 하는 응답, 뮤테이션, 스토어의 이름을 판정하는 함수를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const buildOriginTest = (nodes: Node[], declarators: Declarator[]): ((name: string | undefined, at: number) => boolean) => {
	const readNames = (pattern: Node): string[] => listNodes(pattern).flatMap((node) => (node.type === "Identifier" ? [node.name] : []));
	const functions = nodes.filter(isFunctionNode);
	const hooks = declarators.flatMap((declarator) => {
		const hook = declarator.init === null ? "" : (readCalleeName(unwrapExpression(declarator.init)) ?? "");

		return readNames(declarator.id as Node).map((name) => ({name, hook}));
	});

	return (name, at) => {
		const isParam = functions.some(
			(func) => func.start < at && at <= func.end && func.params.some((param) => readNames(param as Node).includes(name ?? "")),
		);
		if (name === undefined || isParam) return false;

		const declared = hooks.filter((item) => item.name === name);
		if (declared.some((item) => store_hook.test(item.hook))) return name.endsWith("Store");

		return origin_name.test(name) && (declared.length === 0 || declared.some((item) => /^use[A-Z]/.test(item.hook)));
	};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선언 하나의 판정
//
// @desc  응답, 뮤테이션, 스토어를 구조분해하거나 별칭으로 받은 선언의 문구를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readFault = (
	declarator: Declarator,
	source: string,
	isOrigin: (name: string | undefined, at: number) => boolean,
): string | undefined => {
	const {id, init} = declarator;
	if (init === null) return undefined;

	const value = unwrapExpression(init);
	const root = readRootName(value);
	const hook = readCalleeName(value) ?? "";

	if (id.type === "ObjectPattern") {
		const from = readSourceRoot(value);
		if (isOrigin(from, declarator.start)) {
			const [first] = id.properties;
			const key = first?.type === "Property" && first.key.type === "Identifier" ? `.${first.key.name}` : "";

			return `\`${from}\`에서 구조분해하지 않고 쓰는 곳에서 이어 읽습니다. 예: ${source.slice(init.start, init.end)}${key}`;
		}

		const isMutation =
			/^use[A-Z]/.test(hook) &&
			id.properties.some(
				(property) => property.type === "Property" && property.key.type === "Identifier" && mutation_key.test(property.key.name),
			);

		if (store_hook.test(hook)) return `스토어를 구조분해하지 않고 <이름>Store로 받아 읽습니다. 예: ${store_example}`;

		return query_hook.test(hook) || isMutation
			? `\`${hook}\`의 결과를 구조분해하지 않고 response…, mutation…으로 받습니다. 예: responseProductList.data`
			: undefined;
	}
	if (id.type !== "Identifier") return undefined;
	if (store_hook.test(hook) && value.type === "CallExpression" && value.arguments.length === 0 && !id.name.endsWith("Store")) {
		return `\`${id.name}\` 대신 <이름>Store로 받습니다. 예: ${store_example}`;
	}

	return isOrigin(root, declarator.start)
		? `\`${id.name}\` 별칭 없이 쓰는 곳에서 원본을 읽습니다. 예: ${source.slice(init.start, init.end)}`
		: undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 원본 이름의 검사
//
// @desc  응답, 뮤테이션, 스토어를 구조분해하거나 별칭으로 받은 선언을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const nodes = listNodes(file.program);
	const declarators = nodes.filter((node): node is Declarator => node.type === "VariableDeclarator");
	const isOrigin = buildOriginTest(nodes, declarators);
	const imported = new Set(listImports(file.program).map((item) => item.local));
	const reassigned = new Set(
		nodes.flatMap((node) => {
			if (node.type !== "AssignmentExpression" && node.type !== "UpdateExpression") return [];

			const target = node.type === "AssignmentExpression" ? node.left : node.argument;

			return target?.type === "Identifier" ? [target.name] : [];
		}),
	);

	return declarators.flatMap((declarator): Fault[] => {
		const {id, init} = declarator;
		const isAccumulator = id.type === "Identifier" && reassigned.has(id.name);
		const isConstant = init !== null && imported.has(readRootName(init) ?? "");
		const message = isAccumulator || isConstant ? undefined : readFault(declarator, file.source, isOrigin);

		return message === undefined ? [] : [{start: declarator.id.start, message}];
	});
};
