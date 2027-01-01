import type {Node} from "oxc-parser";

import type {CheckedFile} from "../../check-kit/parser.ts";
import type {RuleCheck} from "../../check-kit/rules.ts";
import {listNodes, usesOwnThis} from "./syntax.ts";

const function_message = "function 대신 const 화살표로 선언합니다. 예: const formatPrice = (price: number) => …";
const callback_message = "인라인 콜백은 화살표로 씁니다. 예: rows.map((row) => row.id)";
const method_message = "메서드 축약형 대신 화살표를 담은 속성으로 씁니다. 예: load: async () => { … }";

// -----------------------------------------------------------------------------------------------------------------------------------------
// function을 그대로 두는 자리의 목록 조회
//
// @desc  클래스 메서드, 접근자, 이름을 붙여 인자로 전달한 function 식, 컴포넌트 이름의 속성 함수를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listKept = (node: Node): Node[] => {
	if (node.type === "MethodDefinition" || node.type === "TSAbstractMethodDefinition") return [node.value as Node];
	if (node.type === "Property" && node.kind !== "init") return [node.value as Node];
	if (node.type === "Property" && node.value.type === "FunctionExpression" && /^[A-Z]/.test(node.value.id?.name ?? "")) {
		return [node.value as Node];
	}
	if (node.type !== "CallExpression" && node.type !== "NewExpression") return [];

	return node.arguments.filter((argument) => argument.type === "FunctionExpression" && argument.id !== null);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 화살표로 바꿀 수 없는 함수의 확인
//
// @desc        제너레이터, 자신의 this를 읽는 함수, 단언 함수인 경우 참을 반환합니다.
// @constraint  단언 함수를 const로 선언하려면 타입을 따로 선언해야 하므로 function을 그대로 둡니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isBound = (node: Node): boolean => {
	if (node.type !== "FunctionDeclaration" && node.type !== "FunctionExpression") return true;

	const isAssertion = node.returnType?.typeAnnotation.type === "TSTypePredicate" && node.returnType.typeAnnotation.asserts;

	return node.generator || isAssertion || usesOwnThis(node);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이 검사가 보지 않는 예제
//
// unseenExamples  if 주변의 빈 줄은 `--rule` 없이 실행하는 check.ts가 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const unseenExamples = ["03-incorrect"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함수 선언 형식의 검사
//
// @desc  const 화살표로 바꿀 수 있는 function과 메서드 축약형을 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	const nodes = listNodes(file.program);
	const kept = new Set(nodes.flatMap(listKept));
	const methods = new Set(nodes.flatMap((node) => (node.type === "Property" && node.method ? [node.value as Node] : [])));
	const callbacks = new Set(
		nodes.flatMap((node) => (node.type === "CallExpression" || node.type === "NewExpression" ? (node.arguments as Node[]) : [])),
	);
	const overloaded = new Set(nodes.flatMap((node) => (node.type === "TSDeclareFunction" ? [node.id?.name] : [])));

	return nodes
		.filter((node) => node.type === "FunctionDeclaration" || node.type === "FunctionExpression")
		.filter((node) => !kept.has(node) && !isBound(node))
		.filter((node) => !(node.type === "FunctionDeclaration" && overloaded.has(node.id?.name)))
		.map((node) => {
			if (methods.has(node)) return {start: node.start, message: method_message};

			return {start: node.start, message: callbacks.has(node) ? callback_message : function_message};
		});
};
