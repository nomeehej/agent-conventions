import type {Node, ParamPattern, TSType, TSTypeLiteral} from "oxc-parser";

import type {CheckedFile} from "../../check-kit/parser.ts";
import type {RuleCheck} from "../../check-kit/rules.ts";
import {isFunction, listDeclared, listNodes} from "./syntax.ts";
import type {Declared} from "./syntax.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 3.2 검사의 상수
//
// params_maximum   위치 인자로 받을 수 있는 매개변수의 수입니다.
// fields_maximum   매개변수 자리에 바로 적을 수 있는 객체 타입의 필드 수입니다.
// ordered_name     수학 함수와 비교 함수에서 순서가 관례로 정해진 매개변수의 이름입니다.
// component_name   컴포넌트와 생성자의 이름입니다. 프롭스는 프레임워크 규칙이 정합니다.
// component_param  컴포넌트의 프롭스를 받는 매개변수의 이름입니다.
// wrapper_type     필드를 그대로 두는 타입이며, 첫 타입 인자의 객체 타입을 검사합니다.
// signature_type   타입 선언과 본문 없는 함수에서 매개변수를 적는 선언의 종류입니다.
// field_member     객체 타입에서 필드로 세는 선언의 종류입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const params_maximum = 3;
const fields_maximum = 3;
const ordered_name =
	/^(?:value|min|max|x|y|z|a|b|left|right|start|end|from|to|lower|upper|width|height|previous|prev|current|next|first|second|base|exponent|actual|expected|row|column|source|target)\d?$/;
const component_name = /^[A-Z]/;
const component_param = /^_?props$/;
const wrapper_type = /^(?:Array|ReadonlyArray|Readonly|Partial|Required)$/;
const signature_type = /^TS(?:FunctionType|MethodSignature|CallSignatureDeclaration|DeclareFunction|EmptyBodyFunctionExpression)$/;
const field_member = /^TS(?:Property|Method)Signature$/;

const object_message =
	"매개변수를 객체 하나로 받습니다. 필드가 넷 이상이면 타입에 이름을 붙입니다. 예: (range: {page: number; pageSize: number}) => … 라이브러리 콜백이면 계약 타입을 const에 붙입니다";
const fields_message =
	"필드가 넷 이상인 객체 타입은 파일 위쪽에 이름을 붙여 선언합니다. 같은 뜻의 계약이 있으면 그대로 씁니다. 예: (order: OrderSummary) => …";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 매개변수의 이름 조회
//
// @desc  이름으로 받는 매개변수의 이름을 반환하며, 구조분해와 나머지 매개변수는 빈 글을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readParamName = (param: ParamPattern): string => {
	if (param.type === "AssignmentPattern") return param.left.type === "Identifier" ? param.left.name : "";

	return param.type === "Identifier" ? param.name : "";
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값으로 전달되는 식의 목록 조회
//
// @desc  호출의 인자, JSX 식, 객체의 속성 값, 호출에 넘긴 객체의 축약 속성으로 적힌 식을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listPassedValues = (node: Node): Node[] => {
	if (node.type === "CallExpression" || node.type === "NewExpression") {
		return node.arguments.flatMap((argument): Node[] => {
			if (argument.type !== "ObjectExpression") return [argument as Node];

			return argument.properties.flatMap((property) =>
				property.type === "Property" && property.shorthand ? [property.value as Node] : [],
			);
		});
	}
	if (node.type === "JSXExpressionContainer") return [node.expression as Node];

	return node.type === "Property" && !node.shorthand ? [node.value as Node] : [];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값으로 전달되는 이름의 목록 조회
//
// @desc        값으로 전달되는 식 가운데 이름으로 적은 것을 반환합니다.
// @constraint  이런 함수는 받는 쪽의 계약을 따릅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listPassedNames = (node: Node): string[] =>
	listPassedValues(node).flatMap((value) => (value.type === "Identifier" ? [value.name] : []));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 매개변수의 타입 조회
//
// @desc  적힌 타입의 글을 반환하며, 타입이 없는 경우 리터럴 기본값의 종류를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readParamType = (param: ParamPattern, source: string): string | undefined => {
	const target = param.type === "AssignmentPattern" ? param.left : param;
	const annotation = "typeAnnotation" in target ? target.typeAnnotation?.typeAnnotation : undefined;
	if (annotation) return source.slice(annotation.start, annotation.end).replace(/\s+/g, " ");

	return param.type === "AssignmentPattern" && param.right.type === "Literal" ? typeof param.right.value : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 객체로 묶어야 하는 시그니처의 판정
//
// @desc        매개변수가 셋을 넘거나 이웃한 두 매개변수의 타입이 같은 경우 참을 반환합니다.
// @constraint  순서가 관례로 정해진 이름의 매개변수는 숫자이거나 함수 이름이 compare로 시작하면 수학 함수와 비교 함수로 처리합니다.
// @constraint  이름이 _로 시작하는 매개변수가 있는 함수는 콜백 계약을 따르므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const shouldTakeObject = (declared: Declared, source: string): boolean => {
	const params = declared.params.filter((param) => readParamName(param) !== "this");
	const names = params.map(readParamName);
	const types = params.map((param) => readParamType(param, source));

	if (names.some((name) => name.startsWith("_"))) return false;

	const isMath = names.every((name, index) => ordered_name.test(name) && types[index] === "number");
	const isOverMaximum = params.length > params_maximum && !isMath;
	const isSwappable = types.some((type, index) => {
		if (params[index + 1]?.type === "RestElement") return false;

		const isConventional = type === "number" || declared.name.startsWith("compare");
		const isOrdered = isConventional && ordered_name.test(names[index] ?? "") && ordered_name.test(names[index + 1] ?? "");

		return type !== undefined && type === types[index + 1] && !isOrdered;
	});

	return isOverMaximum || isSwappable;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 타입에 바로 적은 객체 타입 조회
//
// @desc  객체 타입과, 합집합, 교차 타입, 배열의 원소, 필드를 그대로 두는 타입에 적은 객체 타입을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listLiterals = (type: TSType): TSTypeLiteral[] => {
	if (type.type === "TSUnionType" || type.type === "TSIntersectionType") return type.types.flatMap(listLiterals);
	if (type.type === "TSArrayType") return listLiterals(type.elementType);
	if (type.type === "TSTypeOperator") return type.operator === "readonly" ? listLiterals(type.typeAnnotation) : [];
	if (type.type === "TSTypeReference") {
		const name = type.typeName.type === "Identifier" ? type.typeName.name : "";
		const argument = wrapper_type.test(name) ? type.typeArguments?.params[0] : undefined;

		return argument ? listLiterals(argument) : [];
	}

	return type.type === "TSTypeLiteral" ? [type] : [];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 객체 타입의 필드 수
//
// @desc        이름이 다른 필드의 수를 반환합니다.
// @constraint  겹쳐 적은 메서드와 getter, setter는 한 필드입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const countFields = (literal: TSTypeLiteral, source: string): number => {
	const names = literal.members.flatMap((member) => {
		if (!field_member.test(member.type) || !("key" in member)) return [];

		return [source.slice(member.key.start, member.key.end)];
	});

	return new Set(names).size;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 컴포넌트 함수의 조회
//
// @desc  대문자로 시작하는 이름의 함수와, 그 이름에 붙인 memo 같은 호출의 인자를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listComponents = (node: Node): unknown[] => {
	if (node.type === "FunctionDeclaration" || node.type === "FunctionExpression") {
		return component_name.test(node.id?.name ?? "") ? [node] : [];
	}
	if (node.type !== "VariableDeclarator" || node.id.type !== "Identifier" || !component_name.test(node.id.name)) return [];

	return node.init?.type === "CallExpression" ? node.init.arguments : [node.init];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 컴포넌트의 프롭스를 받는 매개변수 확인
//
// @desc        프롭스라는 이름의 매개변수를 받거나 JSX를 적은 함수인 경우 참을 반환합니다.
// @constraint  프롭스의 타입은 프레임워크 규칙이 정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const takesProps = (node: Node, params: ParamPattern[]): boolean =>
	component_param.test(params[0] ? readParamName(params[0]) : "") ||
	listNodes(node).some((child) => child.type === "JSXElement" || child.type === "JSXFragment");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 필드가 많은 매개변수 타입 조회
//
// @desc        컴포넌트가 아닌 함수와 함수 타입의 매개변수에 바로 적은 객체 타입 가운데 필드가 넷 이상인 것을 반환합니다.
// @constraint  타입을 적는 자리는 작성자가 정하므로, 콜백과 객체의 속성 함수도 검사합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listWideTypes = (nodes: Node[], source: string): TSTypeLiteral[] => {
	const components = new Set<unknown>(nodes.flatMap(listComponents));

	return nodes
		.flatMap((node) => {
			if (components.has(node) || !("params" in node) || !(isFunction(node) || signature_type.test(node.type))) return [];

			const params = node.params as ParamPattern[];

			return takesProps(node, params) ? [] : params;
		})
		.flatMap((param) => {
			const target = param.type === "AssignmentPattern" ? param.left : param;
			const annotation = "typeAnnotation" in target ? target.typeAnnotation?.typeAnnotation : undefined;

			return annotation ? listLiterals(annotation) : [];
		})
		.filter((literal) => countFields(literal, source) > fields_maximum);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 객체 매개변수의 검사
//
// @desc  매개변수를 객체 하나로 받아야 하는 함수와, 필드가 많은 객체 타입을 바로 적은 매개변수를 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	const nodes = listNodes(file.program);
	const passed = new Set(nodes.flatMap(listPassedNames));
	const overloaded = new Set(nodes.flatMap((node) => (node.type === "TSDeclareFunction" ? [node.id?.name ?? ""] : [])));

	const crowded = nodes
		.flatMap(listDeclared)
		.filter((declared) => !component_name.test(declared.name) && !passed.has(declared.name) && !overloaded.has(declared.name))
		.filter((declared) => shouldTakeObject(declared, file.source));
	const wide = listWideTypes(nodes, file.source);

	return [
		...crowded.map((declared) => ({start: declared.start, message: object_message})),
		...wide.map((literal) => ({start: literal.start, message: fields_message})),
	];
};
