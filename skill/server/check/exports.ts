import type {Node, Program} from "oxc-parser";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 내보낸 것
//
// isType  타입, 인터페이스처럼 실행할 때 남지 않는 선언인지 나타냅니다.
// value   변수의 값이나 함수의 선언입니다. 이름만 내보내는 `export {…}`에는 없습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface Exported {
	name: string;
	start: number;
	isType: boolean;
	value: Node | null;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선언 하나의 내보낸 것
//
// @desc  변수 선언은 이름마다, 그 밖의 선언은 하나를 반환하며, 이름이 없는 선언은 `default`입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listDeclared = (declaration: Node): Exported[] => {
	if (declaration.type === "VariableDeclaration") {
		return declaration.declarations.flatMap((variable) =>
			variable.id.type === "Identifier"
				? [{name: variable.id.name, start: variable.start, isType: declaration.declare === true, value: variable.init}]
				: [],
		);
	}

	const id = "id" in declaration ? declaration.id : null;
	const name = id?.type === "Identifier" ? id.name : "default";
	const isType = declaration.type === "TSTypeAliasDeclaration" || declaration.type === "TSInterfaceDeclaration";

	return [{name, start: declaration.start, isType, value: declaration}];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일이 내보낸 것의 조회
//
// @desc  선언 앞의 `export`, `export {…}`, `export default`를 모두 읽어, 내보낸 이름과 값을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listExports = (program: Program | undefined): Exported[] =>
	(program?.body ?? []).flatMap((statement) => {
		if (statement.type === "ExportDefaultDeclaration") return listDeclared(statement.declaration);
		if (statement.type !== "ExportNamedDeclaration") return [];
		if (statement.declaration !== null) return listDeclared(statement.declaration);

		return statement.specifiers.map((specifier) => ({
			name: specifier.exported.type === "Identifier" ? specifier.exported.name : specifier.exported.value,
			start: specifier.start,
			isType: statement.exportKind === "type" || specifier.exportKind === "type",
			value: null,
		}));
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 코드 이름의 kebab-case 변환
//
// @desc     대문자 앞에 하이픈을 넣고 소문자로 바꾸며, 연달은 대문자는 한 낱말로 처리합니다.
// @example  ("cancelOrder") → "cancel-order"
// -----------------------------------------------------------------------------------------------------------------------------------------
export const toKebabCase = (name: string): string =>
	name
		.replace(/([a-z0-9])([A-Z])|([A-Z])(?=[A-Z][a-z])/g, (match, lower: string, upper: string) =>
			lower === undefined ? `${match}-` : `${lower}-${upper}`,
		)
		.replace(/_/g, "-")
		.toLowerCase();

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일 이름과 코드 이름의 비교
//
// @desc     하이픈과 대소문자를 빼고 비교하므로, `o-auth`와 `oauth`처럼 줄임말을 나누는 방식의 차이는 같은 이름입니다.
// @example  ("cancel-order", "cancelOrder") → true
// -----------------------------------------------------------------------------------------------------------------------------------------
export const isSameName = (fileName: string, name: string): boolean =>
	fileName.replace(/[-_]/g, "").toLowerCase() === name.replace(/_/g, "").toLowerCase();
