import type {Node, Program} from "oxc-parser";

import type {CheckedFile} from "../../check-kit/parser.ts";
import type {RuleCheck} from "../../check-kit/rules.ts";
import {listNodes} from "./syntax.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 4.6 검사의 상수
//
// bound_name  선언한 상수의 이름입니다.
//
// @constraint  `es-toolkit`의 어느 함수로 바꿀지 코드만으로 알 수 있는 모양은 겹친 `Math.min`, `Math.max`뿐입니다.
// @constraint  구간의 겹침과 모양이 같으므로, 수 리터럴이나 선언한 상수로 한쪽을 막은 식만 검사합니다.
// @constraint  바깥이 Math.min이면 큰 값을 골라 자르는 식일 수 있으므로, 안쪽의 Math.max가 수로 막은 식만 검사합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const bound_name = /^[A-Za-z][A-Za-z0-9]*(?:_[A-Za-z0-9]+)+$/;
const clamp_message =
	"Math.min과 Math.max를 겹치지 않고 es-toolkit의 clamp를 씁니다. 상한이 하한보다 작을 수 있으면 상한을 먼저 맞춥니다. 예: clamp(page, 1, Math.max(1, last_page))";

export const unseenExamples = ["01-incorrect", "03-incorrect"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값 둘을 비교하는 `Math` 호출의 조회
//
// @desc  인자가 펼치지 않은 값 둘인 `Math.min`, `Math.max`의 이름을 반환하며, 그 밖의 식은 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readBound = (node: Node): string | undefined => {
	if (node.type !== "CallExpression" || node.callee.type !== "MemberExpression") return undefined;

	const {object, property} = node.callee;
	if (object.type !== "Identifier" || object.name !== "Math" || property.type !== "Identifier") return undefined;

	const isPair = node.arguments.length === 2 && node.arguments.every((argument) => argument.type !== "SpreadElement");

	return isPair && /^(?:min|max)$/.test(property.name) ? property.name : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// Math.min과 Math.max 호출의 판정
//
// @desc  인자의 수와 관계없이 `Math.min`, `Math.max`를 부르는 식인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isExtreme = (node: Node): boolean =>
	node.type === "CallExpression" &&
	node.callee.type === "MemberExpression" &&
	node.callee.object.type === "Identifier" &&
	node.callee.object.name === "Math" &&
	node.callee.property.type === "Identifier" &&
	/^(?:min|max)$/.test(node.callee.property.name);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 정한 값의 판정
//
// @desc  수 리터럴이나 선언한 상수의 이름인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isFixed = (node: Node, constants: Set<string>): boolean => {
	if (node.type === "Literal") return typeof node.value === "number";
	if (node.type === "UnaryExpression") return isFixed(node.argument, constants);

	return node.type === "Identifier" && constants.has(node.name);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선언한 상수의 조회
//
// @desc  가져오거나 파일 최상위에서 수로 선언한 상수의 이름을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listConstants = (program: Program | undefined): Set<string> =>
	new Set(
		(program?.body ?? []).flatMap((statement) => {
			if (statement.type === "ImportDeclaration") {
				return statement.specifiers.map(({local}) => local.name).filter((name) => bound_name.test(name));
			}

			const declaration = statement.type === "ExportNamedDeclaration" ? statement.declaration : statement;
			if (declaration?.type !== "VariableDeclaration" || declaration.kind !== "const") return [];

			return declaration.declarations.flatMap(({id, init}) =>
				id.type === "Identifier" && bound_name.test(id.name) && init && isFixed(init, new Set()) ? [id.name] : [],
			);
		}),
	);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 범위 제한의 검사
//
// @desc  `Math.min`과 `Math.max`를 겹쳐 범위를 제한한 식을 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	const constants = listConstants(file.program);

	return listNodes(file.program).flatMap((node) => {
		const outer = readBound(node);
		if (outer === undefined || node.type !== "CallExpression") return [];

		const values = node.arguments as Node[];
		const [nested, ...others] = values.filter((value) => readBound(value) !== undefined && readBound(value) !== outer);
		const plain = values.find((value) => value !== nested);
		if (nested?.type !== "CallExpression" || others.length > 0 || !plain || isExtreme(plain)) return [];

		const inner = nested.arguments as Node[];
		const bounds = outer === "min" ? inner : [plain, ...inner];
		const isBounded = bounds.some((value) => isFixed(value, constants));

		return isBounded ? [{start: node.start, message: clamp_message}] : [];
	});
};
