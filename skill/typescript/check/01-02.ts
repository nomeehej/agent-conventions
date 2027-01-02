import type {Node} from "oxc-parser";

import type {CheckedFile} from "../../check-kit/parser.ts";
import type {RuleCheck} from "../../check-kit/rules.ts";
import {listNodes} from "./syntax.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 1.2 검사의 상수
//
// @constraint  원본의 필드 추가를 따라야 하는 타입을 인덱스 접근으로 닫았는지는 뜻으로 판단하므로, 검사하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const pick_message =
	'Pick 대신 interface에 필드를 하나씩 적습니다. 예: interface UserPreview { id: UserRecord["id"]; name?: UserRecord["name"] }';

export const unseenExamples = ["03-incorrect"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 적어 둔 필드 이름의 판정
//
// @desc  타입이 글자 리터럴이거나 글자 리터럴만으로 이은 유니언인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isFieldNames = (node: Node): boolean => {
	if (node.type === "TSUnionType") return node.types.every(isFieldNames);

	return node.type === "TSLiteralType" && node.literal.type === "Literal" && typeof node.literal.value === "string";
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// `Pick`의 검사
//
// @desc        적어 둔 필드 이름을 뽑는 `Pick`을 위반으로 반환합니다.
// @constraint  원본이나 필드 이름이 타입 매개변수인 `Pick`은 interface로 적을 수 없으므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	const nodes = listNodes(file.program);
	const parameters = new Set(nodes.flatMap((node) => (node.type === "TSTypeParameter" ? [node.name.name] : [])));

	return nodes.flatMap((node) => {
		const named = (() => {
			if (node.type === "TSTypeReference") return node.typeName;

			return node.type === "TSInterfaceHeritage" || node.type === "TSClassImplements" ? node.expression : undefined;
		})();
		if (named?.type !== "Identifier" || named.name !== "Pick" || !("typeArguments" in node)) return [];

		const [source, fields] = node.typeArguments?.params ?? [];
		if (source === undefined || fields === undefined || !isFieldNames(fields)) return [];
		if (source.type === "TSTypeReference" && source.typeName.type === "Identifier" && parameters.has(source.typeName.name)) return [];

		return [{start: node.start, message: pick_message}];
	});
};
