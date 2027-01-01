import type {Node, ParamPattern} from "oxc-parser";

import {isTestPath} from "../../check-kit/match.ts";
import {visitNodes, walkTree} from "../../check-kit/tree.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// TypeScript 검사가 함께 쓰는 구문의 종류
//
// function_types  함수를 만드는 노드입니다.
// support_file    story, mock, fixture처럼 테스트를 돕는 파일의 경로입니다.
// own_types       this와 arguments를 새로 갖는 노드입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const function_types = /^(?:ArrowFunctionExpression|FunctionExpression|FunctionDeclaration)$/;
const support_file = /\.stories\.[cm]?tsx?$|(?:^|\/)(?:_?fixtures?|_?mocks?|msw)\//;
const own_types = /^(?:FunctionExpression|FunctionDeclaration|ClassBody)$/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함수 노드의 판정
//
// @desc  함수를 만드는 노드인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const isFunction = (node: Node): boolean => function_types.test(node.type);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트 파일의 판정
//
// @desc  테스트, story, 테스트 자료의 파일 경로인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const isTestFile = (path: string): boolean => isTestPath(path) || support_file.test(path);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값을 바꾸는 식의 대상 조회
//
// @desc  대입과 증감의 대상을 반환하며, 그 밖의 식은 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readWriteTarget = (node: Node): Node | undefined => {
	if (node.type === "AssignmentExpression") return node.left;

	return node.type === "UpdateExpression" ? node.argument : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 구문 노드의 목록 조회
//
// @desc  노드와 모든 자식 노드를 코드의 순서대로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listNodes = (root: unknown): Node[] => {
	const nodes: Node[] = [];

	visitNodes<Node>(root, (node) => nodes.push(node));

	return nodes;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 변수를 읽는 식의 확인
//
// @desc        노드 안에서 그 이름의 변수를 읽는 경우 참을 반환합니다.
// @constraint  점 뒤의 필드 이름과 객체의 키는 이름이 같아도 변수가 아닙니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readsVariable = (root: unknown, name: string): boolean => {
	const nodes = listNodes(root);
	const labels = new Set<Node>(
		nodes.flatMap((node) => {
			if (node.type === "MemberExpression") return node.computed ? [] : [node.property as Node];

			return node.type === "Property" && !node.computed && !node.shorthand ? [node.key as Node] : [];
		}),
	);

	return nodes.some((node) => node.type === "Identifier" && node.name === name && !labels.has(node));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 자식 노드의 목록 조회
//
// @desc  노드 바로 아래의 노드를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listChildren = (node: Node): Node[] =>
	Object.values(node)
		.flat()
		.filter((child): child is Node => typeof child?.type === "string");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함수 자신의 this 사용 확인
//
// @desc        함수가 자신의 this, arguments, super를 읽는 경우, 참을 반환합니다.
// @constraint  화살표 함수 안의 사용도 포함합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const usesOwnThis = (root: Node): boolean => {
	const found: Node[] = [];

	walkTree(root, (node) => {
		const isNewTarget = node.type === "MetaProperty" && node.meta.name === "new";

		if (node.type === "ThisExpression" || node.type === "Super" || isNewTarget) found.push(node);

		return listChildren(node).filter((child) => !own_types.test(child.type));
	});

	return found.length > 0 || readsVariable(root, "arguments");
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름을 붙여 선언한 함수
//
// name    함수의 이름입니다.
// params  this를 제외한 매개변수입니다.
// start   위반을 표시하는 위치입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface Declared {
	name: string;
	params: ParamPattern[];
	start: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름과 시그니처를 직접 정하는 함수의 목록 조회
//
// @desc        함수 선언, 타입을 붙이지 않은 const 함수, 상속과 구현이 없는 클래스의 메서드와 화살표 필드를 반환합니다.
// @constraint  타입을 붙인 함수, 객체의 속성, 인라인 콜백은 계약이 이름과 매개변수를 정하므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listDeclared = (node: Node): Declared[] => {
	if (node.type === "FunctionDeclaration") return [{name: node.id?.name ?? "", params: node.params, start: node.start}];
	if (node.type === "VariableDeclarator") {
		const isOwn = node.init?.type === "ArrowFunctionExpression" || node.init?.type === "FunctionExpression";
		if (!isOwn || node.id.type !== "Identifier" || node.id.typeAnnotation || !node.init || !("params" in node.init)) return [];

		return [{name: node.id.name, params: node.init.params, start: node.start}];
	}

	const isClass = node.type === "ClassDeclaration" || node.type === "ClassExpression";
	if (!isClass || node.superClass || (node.implements?.length ?? 0) > 0) return [];

	return node.body.body.flatMap((member) => {
		if (member.type !== "MethodDefinition" && member.type !== "PropertyDefinition") return [];
		if (member.key.type !== "Identifier" && member.key.type !== "PrivateIdentifier") return [];
		if (member.type === "PropertyDefinition" && (member.typeAnnotation || member.value?.type !== "ArrowFunctionExpression")) return [];
		if (member.type === "MethodDefinition" && member.kind !== "method") return [];

		return member.value && "params" in member.value ? [{name: member.key.name, params: member.value.params, start: member.start}] : [];
	});
};
