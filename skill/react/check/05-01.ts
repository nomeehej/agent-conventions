import type {Node} from "oxc-parser";

import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {isRendering, listComponents, readAnnotation, readTypeName} from "./component.ts";
import {isFunctionNode, listNodes, readCalleeName, readSourceRoot, unwrapExpression} from "./node.ts";
import type {FunctionLike} from "./node.ts";

const props_type = /Props(?:$|With)/;
const component_start = /^[A-Z]/;
const array_method = /^(?:filter|find|flatMap|forEach|map|reduce|some|every|sort|toSorted)$/;
const message = "프롭스를 구조분해하지 않고 props.label처럼 읽습니다. 예: (props: CardProps) => <p>{props.label}</p>";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 컴포넌트의 이름을 받는 값
//
// @desc  기본 내보내기, 대문자로 시작하는 이름과 속성에 둔 값을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readOwnedValue = (node: Node): Node | undefined => {
	if (node.type === "ExportDefaultDeclaration") return node.declaration as Node;
	if (node.type === "VariableDeclarator") {
		return node.id.type === "Identifier" && component_start.test(node.id.name) ? ((node.init ?? undefined) as Node | undefined) : undefined;
	}
	if (node.type === "Property") {
		return node.key.type === "Identifier" && component_start.test(node.key.name) ? (node.value as Node) : undefined;
	}
	if (node.type !== "AssignmentExpression" || node.left.type !== "MemberExpression") return undefined;

	const {property} = node.left;

	return property.type === "Identifier" && component_start.test(property.name) ? (node.right as Node) : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 감싼 함수 안의 함수
//
// @desc        `observer(…)`처럼 감싼 호출을 따라가 첫 인자의 함수를 반환합니다.
// @constraint  배열 메서드의 콜백은 컴포넌트가 아니므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readInner = (value: Node): FunctionLike | undefined => {
	const node = unwrapExpression(value);
	if (isFunctionNode(node)) return node;
	if (node.type !== "CallExpression" || array_method.test(readCalleeName(node) ?? "")) return undefined;

	const [first] = node.arguments;

	return first === undefined ? undefined : readInner(first as Node);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 컴포넌트 함수의 판정
//
// @desc  화면을 그리거나 `children`을 구조분해하는 함수인지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isComponentFunction = (func: FunctionLike): boolean => {
	const param = func.params[0] as Node | undefined;

	return (
		isRendering(func) ||
		(param?.type === "ObjectPattern" && listNodes(param).some((node) => node.type === "Identifier" && node.name === "children"))
	);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 컴포넌트 함수의 목록
//
// @desc  파일 최상위의 컴포넌트, 컴포넌트의 이름을 받는 함수, 첫 매개변수가 프롭스 타입인 함수를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listComponentFunctions = (nodes: Node[], top: FunctionLike[]): FunctionLike[] => {
	const owned = nodes.flatMap((node) => {
		const value = readOwnedValue(node);
		const func = value === undefined ? undefined : readInner(value);

		return func !== undefined && isComponentFunction(func) ? [func] : [];
	});
	const typed = nodes
		.filter(isFunctionNode)
		.filter((node) => props_type.test(readTypeName(readAnnotation(node.params[0]))) && (!node.async || isRendering(node)));

	return [...new Set([...top, ...owned, ...typed])];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 프롭스 구조분해의 검사
//
// @desc        `.tsx`에서 컴포넌트의 프롭스를 매개변수나 본문에서 구조분해한 위치를 반환합니다.
// @constraint  객체의 소문자 속성에 둔 함수는 컴포넌트인지 알 수 없으므로 확인하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	if (!file.path.endsWith(".tsx")) return [];

	const nodes = listNodes(file.program);
	const components = listComponentFunctions(
		nodes,
		listComponents(file.program).map((component) => component.func),
	);

	const inParams = components.flatMap((func): Fault[] => {
		const first = func.params[0] as Node | undefined;
		const param = first?.type === "AssignmentPattern" ? first.left : first;

		return param?.type === "ObjectPattern" ? [{start: param.start, message}] : [];
	});
	const inBody = nodes.flatMap((node): Fault[] => {
		const isDeclared = node.type === "VariableDeclarator";
		if (!isDeclared && node.type !== "AssignmentExpression") return [];

		const pattern = (isDeclared ? node.id : node.left) as Node;
		const value = (isDeclared ? node.init : node.right) as Node | null;
		if (pattern.type !== "ObjectPattern" || value === null) return [];

		const root = readSourceRoot(value);
		const isProps = components.some((func) => {
			const [param] = func.params;

			return func.start < node.start && node.end <= func.end && param?.type === "Identifier" && param.name === root;
		});

		return root === "props" || isProps ? [{start: pattern.start, message}] : [];
	});

	return [...inParams, ...inBody];
};
