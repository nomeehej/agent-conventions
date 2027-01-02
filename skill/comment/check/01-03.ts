import type {Node, Statement} from "oxc-parser";

import {readName} from "../../check-kit/match.ts";
import type {RuleCheck} from "../../check-kit/rules.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상수 묶음 검사의 상수
//
// constant_name   상수의 이름입니다. 한 단어 상수는 만들지 않으므로(typescript 2.3), 두 단어 이상의 이름만 확인합니다.
// reference_name  다른 상수를 참조하는 이름입니다.
// group_break     묶음을 나누는 빈 줄이나 상자의 선입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const constant_name = /^(?:[a-z0-9]+(?:_[a-z0-9]+)+|[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+)$/;
const reference_name = /^(?:undefined|Infinity|(?:Number|Math)\.\w+|(?:[a-z0-9]+(?:_[a-z0-9]+)+|[A-Z0-9]+(?:_[A-Z0-9]+)+)(?:\.\w+)*)$/;
const group_break = /\n[^\S\n]*\r?\n|-{20,}/;
const message =
	"상수는 빈 줄 없이 잇고, 아래 상자의 설명은 위 상자의 이름 줄과 태그 줄로 옮기며, 태그의 줄에는 대상 상수의 이름을 적습니다. 예: const page_size = 50; 다음 줄에 const page_max = 200;";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 적힌 값의 판정
//
// @desc        리터럴과, 리터럴이나 상수로만 만든 배열, 객체, 계산, `Set`, `Map`인 경우, 참을 반환합니다.
// @constraint  빈 배열, 객체, `Set`, `Map`은 채워서 쓰는 값이므로 상수로 처리하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isWritten = (node: Node | null | undefined): boolean => {
	if (node === null || node === undefined) return false;
	if (node.type === "Literal") return true;
	if (node.type === "TemplateLiteral") return node.expressions.every(isWritten);
	if (node.type === "UnaryExpression") return isWritten(node.argument);
	if (node.type === "BinaryExpression") return isWritten(node.left) && isWritten(node.right);
	if (node.type === "TSAsExpression" || node.type === "TSSatisfiesExpression") return isWritten(node.expression);
	if (node.type === "SpreadElement") return isWritten(node.argument);
	if (node.type === "ArrayExpression") return node.elements.length > 0 && node.elements.every(isWritten);
	if (node.type === "ObjectExpression") {
		return (
			node.properties.length > 0 && node.properties.every((property) => isWritten(property.type === "Property" ? property.value : property))
		);
	}
	if (node.type === "NewExpression") {
		return /^(?:Set|Map|RegExp|URL)$/.test(readName(node.callee)) && node.arguments.length > 0 && node.arguments.every(isWritten);
	}

	return reference_name.test(readName(node));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상수 선언의 판정
//
// @desc  `export`를 뺀 문장이, 상수의 이름에 적힌 값을 담은 `const` 선언인 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isConstant = (statement: Statement): boolean => {
	const declaration = statement.type === "ExportNamedDeclaration" ? statement.declaration : statement;
	if (declaration?.type !== "VariableDeclaration" || declaration.kind !== "const" || declaration.declare) return false;

	return declaration.declarations.every(({id, init}) => id.type === "Identifier" && constant_name.test(id.name) && isWritten(init));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상수 묶음의 검사
//
// @desc  빈 줄이나 상자로 나뉜 상수의 뒤쪽 선언을 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = ({source, program}) => {
	const body = (program?.body ?? []) as Statement[];
	return body
		.filter((statement, index) => {
			const previous = body[index - 1];
			if (previous === undefined || !isConstant(previous) || !isConstant(statement)) return false;

			return group_break.test(source.slice(previous.end, statement.start));
		})
		.map(({start}) => ({start, message}));
};
