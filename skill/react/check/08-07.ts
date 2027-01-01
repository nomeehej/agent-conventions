import type {Node} from "oxc-parser";

import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {isFunctionNode, listNodes, listReturns, readCalleeName} from "./node.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이펙트 함수의 이름 기준
//
// effect_hook  이름을 지은 함수를 넘기는 이펙트 훅입니다.
// vague_name   하는 일을 알 수 없는, 실행 시점이나 역할만 나타내는 이름입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const effect_hook = /^use(?:Layout|Insertion)?Effect$/;
const vague_name = /^(?:effect|runEffect|runOnMount|onMount)$|^handle(?=[A-Z]|$)/;
const cleanup = '정리 함수는 이름 없는 화살표로 반환합니다. 예: return () => window.removeEventListener("resize", handleWindowResize)';
const unnamed = "이펙트에는 하는 일을 이름 지은 function을 넘깁니다. 예: useEffect(function watchProduct() {…}, [productId])";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이펙트 함수 이름의 검사
//
// @desc  이펙트에 이름 없는 함수나 함수의 참조, 알 수 없는 이름, 자기 자신을 부르는 이름을 넘긴 위치와 이름 있는 정리 함수를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const nodes = listNodes(file.program);
	const declared = new Set(
		nodes.flatMap((node) => {
			if (node.type === "FunctionDeclaration") return node.id === null ? [] : [node.id.name];
			if (node.type !== "VariableDeclarator" || node.id.type !== "Identifier" || node.init === null) return [];

			return isFunctionNode(node.init as Node) ? [node.id.name] : [];
		}),
	);

	return nodes.flatMap((node): Fault[] => {
		if (node.type !== "CallExpression" || !effect_hook.test(readCalleeName(node) ?? "")) return [];

		const [effect] = node.arguments;
		if (effect?.type === "Identifier") return declared.has(effect.name) ? [{start: effect.start, message: unnamed}] : [];
		if (effect?.type === "ArrowFunctionExpression") return [{start: effect.start, message: unnamed}];
		if (effect?.type !== "FunctionExpression") return [];
		if (effect.id === null) return [{start: effect.start, message: unnamed}];

		const {name} = effect.id;
		if (vague_name.test(name)) return [{start: effect.start, message: `\`${name}\` 대신 동사와 대상으로 짓습니다. 예: watchProduct`}];

		const isSelfCalling = listNodes(effect.body).some(
			(item) => item.type === "CallExpression" && item.callee.type === "Identifier" && item.callee.name === name,
		);

		const named = listReturns(effect)
			.filter((item) => item.type === "FunctionExpression")
			.map((item) => ({start: item.start, message: cleanup}));
		const self = `\`${name}\`: 자기 자신을 부릅니다. 부르는 함수와 다른 이름을 씁니다. 예: startWithNameInput`;

		return isSelfCalling ? [{start: effect.start, message: self}, ...named] : named;
	});
};
