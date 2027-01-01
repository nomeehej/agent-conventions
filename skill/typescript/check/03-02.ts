import type {Node, ParamPattern} from "oxc-parser";

import type {CheckedFile} from "../../check-kit/parser.ts";
import type {RuleCheck} from "../../check-kit/rules.ts";
import {listNodes} from "./syntax.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 3.2 검사의 상수
//
// params_maximum  위치 인자로 받을 수 있는 매개변수의 수입니다.
// ordered_name    수학 함수와 비교 함수에서 순서가 관례로 정해진 매개변수의 이름입니다.
// component_name  컴포넌트와 생성자의 이름입니다. 프롭스는 프레임워크 규칙이 정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const params_maximum = 3;
const ordered_name =
	/^(?:value|min|max|x|y|z|a|b|left|right|start|end|from|to|lower|upper|width|height|previous|prev|current|next|first|second|base|exponent|actual|expected|row|column|source|target)\d?$/;
const component_name = /^[A-Z]/;

const object_message =
	"매개변수를 이름 붙인 객체 타입 하나로 받습니다. 예: (request: ProductPageRequest) => … 라이브러리 콜백이면 계약 타입을 const에 붙입니다";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름을 붙여 선언한 함수
//
// name    함수의 이름입니다.
// params  this를 제외한 매개변수입니다.
// start   위반을 표시하는 위치입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Declared {
	name: string;
	params: ParamPattern[];
	start: number;
}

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
// 시그니처를 직접 정하는 함수의 목록 조회
//
// @desc        함수 선언, 타입을 붙이지 않은 const 함수, 상속과 구현이 없는 클래스의 메서드와 화살표 필드를 반환합니다.
// @constraint  타입을 붙인 함수, 객체의 속성, 인라인 콜백은 계약이 매개변수를 정하므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listDeclared = (node: Node): Declared[] => {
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값으로 전달되는 이름의 목록 조회
//
// @desc        호출의 인자, JSX 식, 객체의 속성 값, 호출에 넘긴 객체의 축약 속성으로 적힌 이름을 반환합니다.
// @constraint  이런 함수는 받는 쪽의 계약을 따릅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listPassedNames = (node: Node): string[] => {
	const passed = (() => {
		if (node.type === "CallExpression" || node.type === "NewExpression") {
			return node.arguments.flatMap((argument): Node[] => {
				if (argument.type !== "ObjectExpression") return [argument as Node];

				return argument.properties.flatMap((property) =>
					property.type === "Property" && property.shorthand ? [property.value as Node] : [],
				);
			});
		}
		if (node.type === "JSXExpressionContainer") return [node.expression];
		if (node.type === "Property" && !node.shorthand) return [node.value];

		return [];
	})();

	return passed.flatMap((value) => (value.type === "Identifier" ? [value.name] : []));
};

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
const needsObject = (declared: Declared, source: string): boolean => {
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
// 객체 매개변수의 검사
//
// @desc  매개변수를 객체 타입 하나로 받아야 하는 함수를 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	const nodes = listNodes(file.program);
	const passed = new Set(nodes.flatMap(listPassedNames));
	const overloaded = new Set(nodes.flatMap((node) => (node.type === "TSDeclareFunction" ? [node.id?.name ?? ""] : [])));

	return nodes
		.flatMap(listDeclared)
		.filter((declared) => !component_name.test(declared.name) && !passed.has(declared.name) && !overloaded.has(declared.name))
		.filter((declared) => needsObject(declared, file.source))
		.map((declared) => ({start: declared.start, message: object_message}));
};
