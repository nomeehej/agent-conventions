import type {Node} from "oxc-parser";

import {readMethod} from "../../check-kit/match.ts";
import type {CheckedFile} from "../../check-kit/parser.ts";
import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {isFunction, listNodes, readsVariable, readWriteTarget} from "./syntax.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙이 더 허용하는 예외
//
// path  예외인 파일의 경로입니다. 구조분해와 별칭을 모두 허용합니다.
// call  값을 만든 호출의 이름입니다. keys와 함께 적으며, 그 호출의 결과를 풀어 읽는 구조분해만 허용합니다.
// keys  call의 결과에서 꺼내도 되는 필드입니다. 새 이름은 `tError`처럼 필드 이름 뒤에 대문자로 이어 짓습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Exception {
	path?: RegExp;
	call?: string;
	keys?: string[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 4.3 검사의 상수
//
// exceptions      규칙이 더 허용하는 예외의 목록입니다. 항목 하나를 더하면 검사에서 제외됩니다.
// runner_name     테스트 러너에서 콜백의 매개변수로 fixture를 전달하는 함수의 이름입니다.
// global_root     실행 환경의 전역 객체입니다. 받아 둔 값은 그 시점의 값을 보관합니다.
// volatile_field  읽는 시점에 따라 값이 달라지는 필드입니다. 값을 저장해 두는 const는 별칭이 아닙니다.
// constant_name   snake_case로 적은 선언된 상수의 이름입니다.
// changes_array   배열을 제자리에서 바꾸는 메서드입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const exceptions: Exception[] = [{call: "useTranslation", keys: ["t"]}];
const runner_name = /^(?:test|it|setup|teardown|(?:before|after)(?:Each|All)|\w*(?:Test|It)|Given|When|Then|And|But|Before|After)$/;
const global_root = /^(?:window|document|process|globalThis|navigator|location|history)$/;
const volatile_field =
	/^(?:current|currentTarget|activeElement|scroll(?:Top|Left|Width|Height|X|Y)|selectionStart|selectionEnd|href|length|size|count|open|disabled|textContent|innerHTML|first(?:Element)?Child|parent(?:Element|Node)|(?:next|previous)(?:Element)?Sibling|value)$/;
const constant_name = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)+$/;
const changes_array = /^(?:push|pop|shift|unshift|splice)$/;

const destructuring_message = "객체를 풀지 않고 필드를 이어 읽습니다. 예: const {name} = product; 대신 쓰는 곳에 product.name";
const translation_message = [
	'useTranslation에서는 t만 풉니다. 예: const {t: tError} = useTranslation("error");',
	"다른 필드는 const translation = useTranslation()으로 받아 translation.i18n처럼 읽습니다",
].join(" ");
const alias_message = "필드나 상수에 이름만 붙인 const를 지우고 쓰는 곳에 그대로 적습니다. 예: product.price";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값을 받는 자리
//
// target  값을 받는 이름이나 구조분해입니다.
// source  그 자리에 값을 주는 식입니다. 매개변수에는 없습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Binding {
	target: Node;
	source?: Node | null;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 호출 대상의 이름 조회
//
// @desc     멤버로 이어진 호출에서는 맨 앞의 이름을 반환합니다.
// @example  (test.beforeEach) → "test"
// -----------------------------------------------------------------------------------------------------------------------------------------
const readRootName = (node: Node): string => {
	if (node.type === "Identifier") return node.name;

	return node.type === "MemberExpression" ? readRootName(node.object) : "";
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 멤버 호출의 이름 조회
//
// @desc     메서드를 부르는 호출에서 맨 앞의 이름과 메서드의 이름을 반환합니다.
// @example  (base.extend({})) → "base.extend"
// -----------------------------------------------------------------------------------------------------------------------------------------
const readMemberName = (node: Node): string =>
	node.type === "CallExpression" && node.callee.type === "MemberExpression" ? `${readRootName(node.callee)}.${readMethod(node)}` : "";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 호출에서 fixture를 받는 매개변수 조회
//
// @desc        러너가 fixture를 전달하는 콜백 매개변수를 반환합니다.
// @constraint  each의 첫 매개변수는 표의 행이고, for는 둘째 매개변수만 fixture입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listFixtureParams = (node: Node): Node[] => {
	if (node.type !== "CallExpression") return [];

	const member = node.callee.type === "MemberExpression" && node.callee.property.type === "Identifier" ? node.callee.property.name : "";
	if (member === "extend" || (member === "use" && runner_name.test(readRootName(node.callee)))) {
		return node.arguments
			.flatMap((argument): Node[] => {
				if (argument.type !== "ObjectExpression") return [argument as Node];

				return argument.properties.flatMap((property) => (property.type === "Property" ? [property.value as Node] : []));
			})
			.flatMap((value): (Node | null)[] => (value.type === "ArrayExpression" ? (value.elements as (Node | null)[]) : [value]))
			.flatMap((value): Node[] => (value && "params" in value ? (value.params as Node[]).slice(0, 1) : []));
	}

	const isTable = node.callee.type === "CallExpression";
	const callee = node.callee.type === "CallExpression" ? node.callee.callee : node.callee;
	if (!runner_name.test(readRootName(callee))) return [];

	const isFor = callee.type === "MemberExpression" && callee.property.type === "Identifier" && callee.property.name === "for";
	if (isTable && !isFor) return [];

	const position = isTable ? 1 : 0;

	return node.arguments.flatMap((argument) => ("params" in argument ? argument.params.slice(position, position + 1) : []));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름으로 넘긴 fixture 함수의 매개변수 조회
//
// @desc  extend와 use에 이름으로 넘긴 함수의 첫 매개변수를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listNamedFixtureParams = (nodes: Node[]): Node[] => {
	const names = new Set(
		nodes
			.filter((node) => node.type === "CallExpression" && node.callee.type === "MemberExpression")
			.filter((node) => /\.(?:extend|use)$/.test(readMemberName(node)))
			.flatMap(listNodes)
			.flatMap((node) => (node.type === "Property" && node.value.type === "Identifier" ? [node.value.name] : [])),
	);

	return nodes.flatMap((node) => {
		if (node.type !== "VariableDeclarator" || node.id.type !== "Identifier" || !names.has(node.id.name)) return [];

		return node.init && "params" in node.init ? (node.init.params as Node[]).slice(0, 1) : [];
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값을 받는 자리의 목록 조회
//
// @desc  변수 선언, 함수의 매개변수, 대입, 반복문, catch에서 값을 받는 자리를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listBindings = (node: Node): Binding[] => {
	if (node.type === "VariableDeclarator") return [{target: node.id, source: node.init}];
	if (node.type === "AssignmentExpression") return [{target: node.left, source: node.right}];
	if (node.type === "ForOfStatement" || node.type === "ForInStatement") return [{target: node.left}];
	if (node.type === "CatchClause") return node.param ? [{target: node.param}] : [];
	if (!isFunction(node) || !("body" in node)) return [];

	return "params" in node ? node.params.map((param) => ({target: param})) : [];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값을 만든 호출의 이름 조회
//
// @desc  이름으로 바로 부른 호출의 이름을 반환하며, await와 타입 단언은 벗겨 읽습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readCalled = (source: Node | null | undefined): string => {
	if (source?.type === "AwaitExpression") return readCalled(source.argument);
	if (source?.type === "TSAsExpression" || source?.type === "TSNonNullExpression") return readCalled(source.expression);
	if (source?.type === "TSSatisfiesExpression") return readCalled(source.expression);

	return source?.type === "CallExpression" && source.callee.type === "Identifier" ? source.callee.name : "";
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 구조분해의 예외 확인
//
// @desc  값을 만든 호출과 꺼내는 필드가 예외 목록의 항목과 일치하는 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isAllowed = (pattern: Node, binding: Binding): boolean => {
	const call = binding.target === pattern ? readCalled(binding.source) : "";
	const keys = (pattern.type === "ObjectPattern" ? pattern.properties : []).map((property) => {
		if (property.type !== "Property" || property.computed) return undefined;
		if (property.key.type !== "Identifier" || property.value.type !== "Identifier") return undefined;

		const suffix = property.value.name.slice(property.key.name.length);
		const isKept = property.value.name.startsWith(property.key.name) && (suffix === "" || /^[A-Z]/.test(suffix));

		return isKept ? property.key.name : undefined;
	});

	return exceptions.some((exception) => exception.call === call && keys.every((key) => key !== undefined && exception.keys?.includes(key)));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 객체 구조분해의 위반 조회
//
// @desc        객체를 풀어 읽는 가장 바깥의 구조분해를 반환합니다.
// @constraint  나머지 요소가 있는 구조분해는 필드를 덜어 내는 식이고, 동적 import는 이름을 가져오는 문장이므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listDestructurings = (nodes: Node[]): Fault[] => {
	const passed = nodes.flatMap(listFixtureParams);
	const fixtures = new Set([...passed, ...listNamedFixtureParams(nodes)]);
	const patterns = nodes
		.flatMap(listBindings)
		.filter((binding) => !fixtures.has(binding.target))
		.filter((binding) => !(binding.source?.type === "AwaitExpression" && binding.source.argument.type === "ImportExpression"))
		.flatMap((binding) =>
			listNodes(binding.target)
				.filter(
					(node) =>
						node.type === "ObjectPattern" &&
						node.properties.length > 0 &&
						!node.properties.some((property) => property.type === "RestElement") &&
						!isAllowed(node, binding),
				)
				.map((pattern) => ({pattern, isTranslation: readCalled(binding.source) === "useTranslation"})),
		);

	const isInside = (pattern: Node): boolean =>
		patterns.some((other) => other.pattern !== pattern && other.pattern.start <= pattern.start && pattern.end <= other.pattern.end);

	return patterns
		.filter((found) => !isInside(found.pattern))
		.map((found) => ({start: found.pattern.start, message: found.isTranslation ? translation_message : destructuring_message}));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 멤버 체인의 필드 이름 조회
//
// @desc  이름으로만 이어진 멤버 체인의 필드를 앞에서부터 반환하며, 호출이나 계산된 접근이 있는 경우 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readFields = (node: Node): string[] | undefined => {
	if (node.type === "ChainExpression" || node.type === "TSNonNullExpression") return readFields(node.expression);
	if (node.type === "Identifier" || node.type === "ThisExpression" || node.type === "MetaProperty") return [];
	if (node.type !== "MemberExpression" || node.computed || node.property.type !== "Identifier") return undefined;

	const fields = readFields(node.object);

	return fields === undefined ? undefined : [...fields, node.property.name];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일에서 값이 바뀌는 식의 목록 조회
//
// @desc  대입, 증감, 배열을 바꾸는 호출의 대상을 코드의 글로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listChangedTexts = (nodes: Node[], source: string): string[] =>
	nodes.flatMap((node) => {
		const isMethod =
			node.type === "CallExpression" &&
			node.callee.type === "MemberExpression" &&
			node.callee.property.type === "Identifier" &&
			changes_array.test(node.callee.property.name);
		if (isMethod) return [source.slice(node.callee.start, node.callee.end)];

		const target = readWriteTarget(node);

		return target ? [source.slice(target.start, target.end)] : [];
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 타입을 좁히는 식의 목록 조회
//
// @desc  조건, switch의 대상, 논리 연산의 왼쪽, assert 함수의 인자를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listChecked = (node: Node): Node[] => {
	if (node.type === "IfStatement" || node.type === "ConditionalExpression") return [node.test];
	if (node.type === "SwitchStatement") return [node.discriminant];
	if (node.type === "LogicalExpression") return [node.left];

	const isAssert = node.type === "CallExpression" && /^(?:assert|invariant)/.test(readRootName(node.callee));

	return isAssert && node.type === "CallExpression" ? (node.arguments as Node[]) : [];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름과 비교하는 식의 목록 조회
//
// @desc  그 이름과 크기나 같음을 비교하는 반대쪽 식의 글을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listCompared = (nodes: Node[], name: string, source: string): string[] =>
	nodes.flatMap((node) => {
		if (node.type !== "BinaryExpression") return [];

		const sides = [node.left, node.right].map((side) => source.slice(side.start, side.end));

		return sides.includes(name) ? sides : [];
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// const가 받아 둔 값
//
// text      받아 둔 식의 코드 글입니다.
// fields    식에서 이어 읽는 필드의 이름입니다.
// changed   파일에서 값을 바꾸는 식의 글입니다.
// compared  그 이름과 비교하는 식의 글입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Snapshot {
	text: string;
	fields: string[];
	changed: string[];
	compared: string[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 저장해 둔 값의 확인
//
// @desc        바뀌기 전의 값을 보관하는 const인 경우 참을 반환합니다.
// @constraint  전역 객체의 필드, 파일에서 바꾸는 값, 선언한 함수 안에서 받아 둔 값과 원래 식을 비교하는 값이 해당합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isSnapshotOf = (params: Snapshot): boolean => {
	const segments = params.text.split(/\?\.|\./);
	const prefixes = segments.map((_, index) => segments.slice(0, index + 1).join("."));

	return (
		global_root.test(segments[0] ?? "") ||
		params.fields.some((field) => volatile_field.test(field)) ||
		params.changed.some((target) => prefixes.includes(target) || target.startsWith(`${params.text}.`)) ||
		params.compared.includes(params.text)
	);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 좁혀서 콜백에 넘기는 값의 확인
//
// @desc        함수 안에서 조건으로 확인한 이름을 그 안쪽 함수가 읽는 경우 참을 반환합니다.
// @constraint  속성의 타입 좁히기는 콜백 안으로 이어지지 않으므로, const를 지우면 타입 오류가 발생합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isNarrowedForCallback = (name: string, declared: Node, functions: Node[]): boolean => {
	const scope = functions.findLast((body) => body.start < declared.start && declared.end < body.end);
	const nodes = listNodes(scope);
	const isChecked = nodes.flatMap(listChecked).some((checked) => readsVariable(checked, name));

	return isChecked && nodes.some((node) => isFunction(node) && node.start > declared.end && readsVariable(node, name));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름만 붙인 const의 위반 조회
//
// @desc        함수 안에서 필드나 선언된 상수를 그대로 받는 const를 반환합니다.
// @constraint  값이 나중에 바뀌는 필드를 받아 두는 const는 3.8의 지역 값이므로 제외합니다.
// @constraint  타입을 적은 const는 값의 타입을 바꿔 받는 선언이므로 제외합니다.
// @constraint  조건으로 좁힌 필드를 콜백에 넘기려고 받아 두는 const는 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listAliases = (nodes: Node[], source: string): Fault[] => {
	const functions = nodes.filter(isFunction);
	const changed = listChangedTexts(nodes, source);

	return nodes
		.flatMap((node) => (node.type === "VariableDeclaration" && node.kind === "const" ? node.declarations : []))
		.filter((declarator) => functions.some((body) => body.start < declarator.start && declarator.end < body.end))
		.flatMap((declarator) => {
			if (declarator.id.type !== "Identifier" || declarator.id.typeAnnotation || !declarator.init) return [];

			const isConstant = declarator.init.type === "Identifier" && constant_name.test(declarator.init.name);
			const fields = declarator.init.type === "Identifier" ? undefined : readFields(declarator.init);
			const text = source.slice(declarator.init.start, declarator.init.end);
			const scope = functions.findLast((body) => body.start < declarator.start && declarator.end < body.end);
			const compared = listCompared(listNodes(scope), declarator.id.name, source);
			const isSnapshot = fields !== undefined && isSnapshotOf({text, fields, changed, compared});
			const isField = fields !== undefined && fields.length > 0 && !isSnapshot;
			if (isField && isNarrowedForCallback(declarator.id.name, declarator, functions)) return [];

			return isConstant || isField ? [{start: declarator.start, message: alias_message}] : [];
		});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 객체 필드 읽기의 검사
//
// @desc  객체 구조분해와 이름만 붙인 const를 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	if (exceptions.some((exception) => exception.path?.test(file.path))) return [];

	const nodes = listNodes(file.program);

	return [...listDestructurings(nodes), ...listAliases(nodes, file.source)];
};
