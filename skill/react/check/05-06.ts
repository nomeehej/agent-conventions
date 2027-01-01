import type {Node, Program} from "oxc-parser";

import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {listComponents} from "./component.ts";
import type {Component} from "./component.ts";
import {listNodes, readCalleeName} from "./node.ts";
import {isTestFile, listImports} from "./source.ts";

const passing_wrapper = /^(?:PropsWithChildren|Readonly)$/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일 최상위에 선언한 타입
//
// index  선언한 문장의 차례입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface LocalType {
	name: string;
	start: number;
	index: number;
	isExported: boolean;
	isObjectAlias: boolean;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일의 타입 선언 목록
//
// @desc  파일 최상위의 interface와 type 별칭을 선언의 차례와 함께 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listLocalTypes = (program: Program): LocalType[] => {
	const listed = new Set(
		program.body.flatMap((statement) =>
			statement.type === "ExportNamedDeclaration"
				? statement.specifiers.flatMap((specifier) => (specifier.local.type === "Identifier" ? [specifier.local.name] : []))
				: [],
		),
	);

	return program.body.flatMap((statement, index) => {
		const declaration = (statement.type === "ExportNamedDeclaration" ? statement.declaration : statement) as Node | null;
		if (declaration?.type !== "TSInterfaceDeclaration" && declaration?.type !== "TSTypeAliasDeclaration") return [];

		const name = declaration.id.name;
		const isObjectAlias = declaration.type === "TSTypeAliasDeclaration" && declaration.typeAnnotation.type === "TSTypeLiteral";

		return [{name, start: declaration.start, index, isExported: statement !== declaration || listed.has(name), isObjectAlias}];
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 프롭스 타입의 원본
//
// @desc  `PropsWithChildren`과 `Readonly`를 벗긴 타입을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const unwrapType = (type: Node): Node => {
	if (type.type !== "TSTypeReference" || type.typeName.type !== "Identifier" || !passing_wrapper.test(type.typeName.name)) return type;

	const [first] = type.typeArguments?.params ?? [];

	return first === undefined ? type : unwrapType(first as Node);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 컴포넌트를 감싸 내보내는 이름의 프롭스
//
// @desc     `memo`, `forwardRef`, `create`로 감싼 이름의 프롭스 이름을 반환합니다.
// @example  (export const Card = memo(CardBase), "CardBase") → ["CardProps"]
// -----------------------------------------------------------------------------------------------------------------------------------------
const listOuterNames = (program: Program, inner: string): string[] =>
	listNodes(program).flatMap((node) => {
		if (node.type !== "VariableDeclarator" || node.id.type !== "Identifier" || node.init?.type !== "CallExpression") return [];
		if (!/^(?:memo|forwardRef|create)$/.test(readCalleeName(node.init) ?? "")) return [];

		const [first] = node.init.arguments;

		return first?.type === "Identifier" && first.name === inner ? [`${node.id.name}Props`] : [];
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 컴포넌트 하나의 프롭스 선언 판정
//
// @desc        `<컴포넌트>Props` interface를 내보내 바로 위에 선언하지 않은 경우, 위치와 문구를 반환합니다.
// @constraint  다른 파일에서 가져온 타입은 폴더 밖과 함께 쓰는 계약이므로 확인하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readFault = (program: Program, component: Component, types: LocalType[]): Fault | undefined => {
	const annotation = component.propsType;
	if (annotation === undefined) return undefined;

	const expected = `${component.name}Props`;
	const declare = `\`export interface ${expected} {…}\`를 컴포넌트 바로 위에 선언해 받습니다`;
	const type = unwrapType(annotation);
	if (type.type === "TSTypeLiteral" || type.type === "TSIntersectionType") return {start: type.start, message: declare};
	if (type.type !== "TSTypeReference") return undefined;
	if (type.typeName.type !== "Identifier") {
		const left = type.typeName.type === "TSQualifiedName" && type.typeName.left.type === "Identifier" ? type.typeName.left.name : "";
		const isForeign = listImports(program).some((item) => item.local === left && item.source !== "react");

		return isForeign ? undefined : {start: type.start, message: declare};
	}

	const name = type.typeName.name;
	const local = types.find((item) => item.name === name);
	if (local === undefined) {
		const isFromReact = listImports(program).some((item) => item.local === name && item.source === "react");

		return isFromReact ? {start: type.start, message: declare} : undefined;
	}

	const {start} = local;

	if (local.isObjectAlias) {
		return {start, message: `\`${name}\`: 객체 프롭스는 type 대신 interface로 선언합니다. 예: export interface ${expected} {…}`};
	}
	if (name !== expected && !listOuterNames(program, component.name).includes(name)) {
		return {start, message: `\`${name}\` 이름을 \`${expected}\`로 바꿉니다. 프롭스의 이름은 <컴포넌트>Props입니다`};
	}
	if (!local.isExported) return {start, message: `\`${name}\`: 프롭스는 내보냅니다. 예: export interface ${expected} {…}`};

	const index = program.body.indexOf(component.statement);

	return local.index === index - 1
		? undefined
		: {start, message: `\`${name}\` 선언을 \`${component.name}\` 바로 위로 옮깁니다. 사이에 다른 선언을 두지 않습니다`};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 프롭스 선언의 검사
//
// @desc  컴포넌트의 프롭스를 이름, 형식, 공개, 위치의 기준과 다르게 선언한 위치를 반환하며, 테스트와 story는 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const {program} = file;
	if (program === undefined || !file.path.endsWith(".tsx") || isTestFile(file.path)) return [];

	const types = listLocalTypes(program);

	return listComponents(program).flatMap((component) => readFault(program, component, types) ?? []);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일의 구조로 알 수 없는 예제
//
// @desc  03-incorrect는 프롭의 설명을 컴포넌트의 상자에 적은 예제이며, 상자의 위치는 comment의 검사가 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const unseenExamples = ["03-incorrect"];
