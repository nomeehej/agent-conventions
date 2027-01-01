import type {Node, TSSignature} from "oxc-parser";

import type {CheckedFile} from "../../check-kit/parser.ts";
import type {RuleCheck} from "../../check-kit/rules.ts";
import {listNodes} from "./syntax.ts";

const interface_message = "객체 계약은 type 대신 interface로 선언합니다. 예: interface ProductSummary { id: string; name: string }";
const type_message = "함수 시그니처는 interface 대신 type으로 선언합니다. 예: type SelectRow = (row: Row) => void;";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 조합에 쓰인 타입 이름 조회
//
// @desc        유니언과 교차 타입의 항목으로 적힌 타입의 이름을 반환합니다.
// @constraint  null과 undefined만 더한 유니언은 객체를 조합한 타입이 아닙니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listComposedNames = (node: Node): string[] => {
	if (node.type !== "TSUnionType" && node.type !== "TSIntersectionType") return [];

	const parts = node.types.filter((part) => part.type !== "TSNullKeyword" && part.type !== "TSUndefinedKeyword");
	if (parts.length < 2) return [];

	return parts.flatMap((part) => (part.type === "TSTypeReference" && part.typeName.type === "Identifier" ? [part.typeName.name] : []));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 유니언의 구분 필드 판정
//
// @desc  타입이 문자열 리터럴 하나인 필드인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isDiscriminant = (member: TSSignature): boolean => {
	if (member.type !== "TSPropertySignature") return false;

	const type = member.typeAnnotation?.typeAnnotation;

	return type?.type === "TSLiteralType" && type.literal.type === "Literal" && typeof type.literal.value === "string";
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 객체 계약인 type의 판정
//
// @desc        필드나 메서드를 적은 객체 리터럴 타입을 바로 받은 type 별칭인 경우 참을 반환합니다.
// @constraint  문자열 리터럴 타입의 필드가 있는 객체는 다른 파일의 유니언에서 구분하는 항목이므로 제외합니다.
// @constraint  호출 시그니처와 필드를 함께 적은 타입은 어느 쪽 계약인지 판단이 필요하므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isObjectAlias = (node: Node): boolean =>
	node.type === "TSTypeAliasDeclaration" &&
	node.typeAnnotation.type === "TSTypeLiteral" &&
	node.typeAnnotation.members.some((member) => member.type === "TSPropertySignature" || member.type === "TSMethodSignature") &&
	!node.typeAnnotation.members.some((member) => member.type === "TSCallSignatureDeclaration" || isDiscriminant(member));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함수 시그니처만 적은 interface의 판정
//
// @desc  상속 없이 호출 시그니처만 적은 interface인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isCallInterface = (node: Node): boolean =>
	node.type === "TSInterfaceDeclaration" &&
	(node.extends?.length ?? 0) === 0 &&
	node.body.body.length === 1 &&
	node.body.body[0]?.type === "TSCallSignatureDeclaration";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 객체 계약과 타입 조합의 검사
//
// @desc  객체 계약인 type 별칭과 함수 시그니처만 적은 interface를 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	const nodes = listNodes(file.program);
	const composed = new Set(nodes.flatMap(listComposedNames));
	const external = nodes.filter((node) => node.type === "TSModuleDeclaration");

	return nodes
		.filter((node) => isObjectAlias(node) || isCallInterface(node))
		.filter((node) => !external.some((module) => module.start < node.start && node.end < module.end))
		.filter((node) => !(node.type === "TSTypeAliasDeclaration" && composed.has(node.id.name)))
		.map((node) => ({start: node.start, message: isCallInterface(node) ? type_message : interface_message}));
};
