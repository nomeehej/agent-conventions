import type {Node, Program, Statement} from "oxc-parser";

import {isFunctionNode, listNodes, listReturns, readCalleeName, unwrapExpression} from "./node.ts";
import type {FunctionLike} from "./node.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 컴포넌트를 판정하는 상수
//
// component_name     컴포넌트의 이름입니다. 소문자가 없는 이름은 상수입니다.
// component_wrapper  컴포넌트를 감싸 같은 이름으로 내보내는 함수입니다. `NiceModal.create`는 `create`로 읽습니다.
// typed_component    프롭스를 타입 인자로 받는 React의 함수 타입입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const component_name = /^[A-Z][A-Za-z0-9]*[a-z][A-Za-z0-9]*$/;
const component_wrapper = /^(?:memo|forwardRef|create)$/;
const typed_component = /^(?:FC|FunctionComponent|VFC)$/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일 최상위의 컴포넌트 하나
//
// statement  컴포넌트를 선언한 파일 최상위의 문장입니다.
// wrapper    컴포넌트를 감싼 함수의 이름입니다.
// propsType  매개변수, `FC<…>`, `forwardRef<…>`에 적은 프롭스의 타입입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface Component {
	name: string;
	func: FunctionLike;
	statement: Statement;
	isExported: boolean;
	wrapper: string | undefined;
	propsType: Node | undefined;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 컴포넌트 이름의 판정
//
// @desc  PascalCase 이름인지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const isComponentName = (name: string): boolean => component_name.test(name);

// -----------------------------------------------------------------------------------------------------------------------------------------
// JSX 식의 판정
//
// @desc  요소나 Fragment인지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const isJsx = (node: Node): boolean => node.type === "JSXElement" || node.type === "JSXFragment";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 타입 표기의 타입
//
// @desc  매개변수나 이름에 적은 타입을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readAnnotation = (target: unknown): Node | undefined =>
	(target as {typeAnnotation?: {typeAnnotation: Node} | null} | undefined)?.typeAnnotation?.typeAnnotation;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 타입 참조의 이름
//
// @desc     타입 참조의 마지막 이름을 반환하며, 타입 참조가 아니면 빈 글자를 반환합니다.
// @example  (React.FC<CardProps>) → "FC"
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readTypeName = (type: Node | undefined): string => {
	if (type?.type !== "TSTypeReference") return "";
	if (type.typeName.type === "Identifier") return type.typeName.name;

	return type.typeName.type === "TSQualifiedName" ? type.typeName.right.name : "";
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 화면을 그리는 함수의 판정
//
// @desc  JSX가 있거나, null을 반환하거나, 매개변수의 타입이 `Props`로 끝나는 함수인지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const isRendering = (func: FunctionLike): boolean => {
	if (listNodes(func.body).some(isJsx)) return true;
	if (listReturns(func).some((node) => node.type === "Literal" && node.value === null)) return true;

	return readTypeName(readAnnotation(func.params[0])).endsWith("Props");
};

const readPropsType = (id: unknown, value: Node, func: FunctionLike): Node | undefined => {
	const direct = readAnnotation(func.params[0]);
	if (direct !== undefined) return direct;

	const declared = readAnnotation(id);
	if (declared?.type === "TSTypeReference" && typed_component.test(readTypeName(declared))) {
		return declared.typeArguments?.params[0] as Node | undefined;
	}

	const node = unwrapExpression(value);
	if (node.type !== "CallExpression") return undefined;

	return node.typeArguments?.params[readCalleeName(node) === "forwardRef" ? 1 : 0] as Node | undefined;
};

const readFunction = (value: Node): {func: FunctionLike; wrapper: string | undefined} | undefined => {
	const node = unwrapExpression(value);
	if (isFunctionNode(node)) return {func: node, wrapper: undefined};

	const wrapper = readCalleeName(node);
	if (node.type !== "CallExpression" || !component_wrapper.test(wrapper ?? "")) return undefined;

	const inner = node.arguments[0] === undefined ? undefined : readFunction(node.arguments[0] as Node);

	return inner === undefined ? undefined : {func: inner.func, wrapper};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일의 컴포넌트 목록
//
// @desc        파일 최상위에 선언한 컴포넌트를 선언의 순서대로 반환합니다.
// @constraint  객체의 속성이나 함수 안에 선언한 컴포넌트는 포함하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listComponents = (program: Program | undefined): Component[] => {
	const body = program?.body ?? [];
	const exported = new Set(
		body.flatMap((statement) => {
			if (statement.type === "ExportDefaultDeclaration" && statement.declaration.type === "Identifier") return [statement.declaration.name];
			if (statement.type !== "ExportNamedDeclaration") return [];

			return statement.specifiers.flatMap((specifier) => (specifier.local.type === "Identifier" ? [specifier.local.name] : []));
		}),
	);

	return body.flatMap((statement) => {
		const isInline = statement.type === "ExportNamedDeclaration" || statement.type === "ExportDefaultDeclaration";
		const declaration = (isInline ? statement.declaration : statement) as Node | null;
		const named =
			declaration?.type === "VariableDeclaration"
				? declaration.declarations.map((item) => ({id: item.id, value: item.init as Node | null}))
				: [{id: declaration?.type === "FunctionDeclaration" ? declaration.id : null, value: declaration}];

		return named.flatMap(({id, value}) => {
			if (id?.type !== "Identifier" || value === null || !isComponentName(id.name)) return [];

			const found = readFunction(value);
			if (found === undefined || !isRendering(found.func)) return [];

			const propsType = readPropsType(id, value, found.func);

			return [{name: id.name, statement, isExported: isInline || exported.has(id.name), propsType, ...found}];
		});
	});
};
