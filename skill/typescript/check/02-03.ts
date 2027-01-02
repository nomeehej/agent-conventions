import type {Node, Statement, VariableDeclarator} from "oxc-parser";

import type {CheckedFile} from "../../check-kit/parser.ts";
import type {RuleCheck} from "../../check-kit/rules.ts";
import {listNodes, readWriteTarget} from "./syntax.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 2.3 검사의 상수
//
// capital_name     `LOAN_STATUSES`처럼 대문자와 `_`로 지은 이름입니다.
// camel_name       `loanStatuses`처럼 낱말을 대문자로 이은 이름입니다.
// framework_names  Next.js와 SvelteKit의 라우트 설정처럼 프레임워크가 정한 이름입니다.
// changing_method  배열의 내용을 바꾸는 메서드입니다.
//
// @constraint  객체 안의 키는 외부 계약이 정할 수 있고, `as const`가 없는 객체는 라이브러리의 인자일 수 있으므로 검사하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const capital_name = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+$/;
const camel_name = /^[a-z][a-z0-9]*[A-Z]/;
const framework_names = new Set(["contentType", "dynamicParams", "fetchCache", "maxDuration", "preferredRegion", "trailingSlash"]);
const changing_method = /^(?:push|unshift|pop|shift|splice|sort|reverse|fill|copyWithin)$/;

export const unseenExamples = ["03-incorrect"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 적어 둔 값의 판정
//
// @desc        글, 수, 정규식의 리터럴이거나, 그 리터럴만으로 만든 배열과 객체인 경우 참을 반환합니다.
// @constraint  빈 글, 참과 거짓, `null`, 빈 배열은 뒤에서 채우거나 바꾸는 값일 수 있으므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isWritten = (node: Node): boolean => {
	if (node.type === "Literal") return typeof node.value === "number" || Boolean(node.value && typeof node.value !== "boolean");
	if (node.type === "TemplateLiteral") return node.expressions.length === 0;
	if (node.type === "UnaryExpression") return node.operator === "-" && isWritten(node.argument);

	return false;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값의 묶음 판정
//
// @desc  적어 둔 값이거나, 적어 둔 값만 담은 배열과 객체인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isSet = (node: Node): boolean => {
	if (node.type === "ArrayExpression") return node.elements.length > 0 && node.elements.every((item) => item !== null && isSet(item));
	if (node.type === "ObjectExpression") {
		return node.properties.length > 0 && node.properties.every((property) => property.type === "Property" && isSet(property.value));
	}

	return isWritten(node);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 불변 데이터 상수의 판정
//
// @desc  적어 둔 값 하나나, 그 값의 배열, `as const`를 붙인 배열과 객체인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isData = (node: Node): boolean => {
	if (node.type === "TSSatisfiesExpression") return isData(node.expression);
	if (node.type === "TSAsExpression") {
		const {typeAnnotation} = node;
		const isConst =
			typeAnnotation.type === "TSTypeReference" &&
			typeAnnotation.typeName.type === "Identifier" &&
			typeAnnotation.typeName.name === "const";

		return isConst ? isSet(node.expression) : isData(node.expression);
	}
	if (node.type === "ArrayExpression") return node.elements.length > 0 && node.elements.every((item) => item !== null && isWritten(item));

	return isWritten(node);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 최상위 상수의 조회
//
// @desc  내보낸 선언을 포함하여, 파일 최상위의 `const` 선언을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listTopConstants = (statement: Statement): VariableDeclarator[] => {
	const declaration = statement.type === "ExportNamedDeclaration" ? statement.declaration : statement;

	return declaration?.type === "VariableDeclaration" && declaration.kind === "const" ? declaration.declarations : [];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 바꾸는 배열의 이름 조회
//
// @desc  항목을 더하거나 빼는 메서드를 부르거나 필드에 대입한 이름을 반환하며, 그 값은 불변 데이터가 아닙니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listChanged = (file: CheckedFile): Set<string> =>
	new Set(
		listNodes(file.program).flatMap((node) => {
			const target = readWriteTarget(node);
			if (target?.type === "MemberExpression" && target.object.type === "Identifier") return [target.object.name];
			if (node.type !== "MemberExpression" || node.object.type !== "Identifier" || node.property.type !== "Identifier") return [];

			return changing_method.test(node.property.name) ? [node.object.name] : [];
		}),
	);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 제안하는 이름
//
// @desc     적어 둔 값의 이름은 snake_case로, 그 밖의 이름은 camelCase로 바꿉니다.
// @example  ("maxRGBValue", true) → "max_rgb_value"
// -----------------------------------------------------------------------------------------------------------------------------------------
const toSuggested = (name: string, isConstant: boolean): string => {
	const snake = name
		.replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
		.replace(/([a-z0-9])([A-Z])/g, "$1_$2")
		.toLowerCase();

	return isConstant ? snake : snake.replace(/_([a-z0-9])/g, (_match, letter: string) => letter.toUpperCase());
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함수의 판정
//
// @desc  함수나 클래스를 적은 식인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isDefined = (node: Node): boolean => /^(?:ArrowFunctionExpression|FunctionExpression|ClassExpression)$/.test(node.type);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름의 위반 문구
//
// @desc        바꿀 이름의 예를 담은 문구를 반환합니다.
// @constraint  상수인지 만든 객체인지 코드만으로 알 수 없는 값은 두 형태를 모두 적습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const buildMessage = (name: string, value: Node, isConstant: boolean): string => {
	if (isConstant) return `모듈의 상수 ${name}은 snake_case로 짓습니다. 예: const ${toSuggested(name, true)} = …`;
	if (isDefined(value)) return `불변 데이터가 아닌 값 ${name}은 camelCase로 짓습니다. 예: const ${toSuggested(name, false)} = …`;

	const forms = `${toSuggested(name, true)}, 함수, 스키마, 만든 객체면 ${toSuggested(name, false)}`;

	return `대문자 이름 ${name}을 바꿉니다. 상수면 ${forms}로 짓습니다`;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상수 이름의 검사
//
// @desc  파일 최상위의 `const`에서 대문자로 지은 이름과, 적어 둔 값에 camelCase로 지은 이름을 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	const changed = listChanged(file);

	return (file.program?.body ?? []).flatMap(listTopConstants).flatMap((declarator) => {
		if (declarator.id.type !== "Identifier" || !declarator.init) return [];

		const {name} = declarator.id;
		const isConstant = isData(declarator.init) && !changed.has(name);
		const isCamelData = camel_name.test(name) && !framework_names.has(name) && isConstant;
		if (!capital_name.test(name) && !isCamelData) return [];

		return [{start: declarator.start, message: buildMessage(name, declarator.init, isConstant)}];
	});
};
