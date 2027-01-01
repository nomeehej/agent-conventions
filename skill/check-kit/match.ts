import type {Node, Program} from "oxc-parser";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사가 함께 쓰는 판정의 상수
//
// test_path  테스트 파일과 테스트 폴더의 파일입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const test_path = /(?:^|\/)(?:test|tests|__tests__|__mocks__|e2e)\/|\.(?:test|spec)\.[cm]?tsx?$/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트 파일의 판정
//
// @desc  테스트 파일이나 테스트 폴더의 파일인 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const isTestPath = (path: string): boolean => test_path.test(path);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 적힌 문자열의 조회
//
// @desc  문자열 리터럴이나 `${…}`를 `x`로 채운 템플릿의 글을 반환하며, 그 밖의 값은 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readText = (node: Node | null | undefined): string | undefined => {
	if (node?.type === "TemplateLiteral") return node.quasis.map((quasi) => quasi.value.raw).join("x");

	return node?.type === "Literal" && typeof node.value === "string" ? node.value : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 점으로 이은 이름의 조회
//
// @desc     `process.once`처럼 이름과 속성만으로 이어진 식의 이름을 반환하며, 호출이나 대괄호가 있으면 빈 문자열입니다.
// @example  (process.once) → "process.once"
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readName = (node: Node | null | undefined): string => {
	if (node?.type === "Identifier") return node.name;
	if (node?.type !== "MemberExpression" || node.computed) return "";

	const object = readName(node.object);

	return object === "" ? "" : `${object}.${node.property.name}`;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 부른 메서드의 이름 조회
//
// @desc     `a.b().openapi(…)`처럼 어떤 값에 부른 호출에서 메서드의 이름을 반환하며, 메서드의 호출이 아니면 빈 문자열입니다.
// @example  (rows.nth(1)) → "nth"
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readMethod = (node: Node): string => {
	if (node.type !== "CallExpression" || node.callee.type !== "MemberExpression" || node.callee.computed) return "";

	return node.callee.property.name;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 객체에 적힌 값의 조회
//
// @desc  객체 리터럴에서 이름이 같은 속성의 값을 반환하며, 객체가 아니거나 속성이 없으면 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findValue = (node: Node | null | undefined, name: string): Node | undefined => {
	if (node?.type !== "ObjectExpression") return undefined;

	const found = node.properties.find(
		(property) => property.type === "Property" && !property.computed && (readName(property.key) || readText(property.key)) === name,
	);

	return found?.type === "Property" ? found.value : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 가져온 이름
//
// source  가져온 곳의 경로입니다.
// name    파일에서 쓰는 이름입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface ImportedName {
	source: string;
	name: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일이 가져온 이름의 조회
//
// @desc  `import`마다 가져온 곳과 파일에서 쓰는 이름을 반환하며, 이름 없이 불러오는 `import`는 빈 이름입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listImports = (program: Program | undefined): ImportedName[] =>
	(program?.body ?? []).flatMap((statement) => {
		if (statement.type !== "ImportDeclaration") return [];

		const source = statement.source.value;

		return statement.specifiers.length === 0
			? [{source, name: ""}]
			: statement.specifiers.map((specifier) => ({source, name: specifier.local.name}));
	});
