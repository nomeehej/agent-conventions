import type {Node} from "oxc-parser";

import type {CheckedFile} from "../../check-kit/parser.ts";
import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {isTestFile, listNodes} from "./syntax.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 2.6 검사의 상수
//
// env_file       환경 값을 읽는 하나뿐인 파일입니다.
// tool_config    앱의 config를 가져올 수 없는 도구의 설정 파일입니다.
// env_root       환경 값을 담은 객체입니다.
// wrapping_call  읽은 값의 형을 바꾸는 함수입니다.
// parser_method  스키마가 값을 확인하는 메서드입니다.
// system_key     운영체제, 터미널, CI 실행기가 정하는 값의 키입니다. 프로젝트의 설정이 아닙니다.
// exported_name  config/env.ts에서 내보내는 이름의 접두사입니다.
// flag_name      기능 플래그의 접두사입니다. config/feature.ts에 둡니다.
// public_secret  클라이언트에 노출되는 접두사로 읽는 비밀값의 키입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const env_file = /(?:^|\/)config\/env\.[cm]?[jt]sx?$/;
const tool_config = /\.config\.[cm]?[jt]s$/;
const env_root = /^(?:process|import\.meta)\.env$/;
const wrapping_call = /^(?:Number|Boolean|String|parseInt|parseFloat)$/;
const parser_method = /^(?:safeParse|parse)(?:Async)?$/;
const system_key =
	/^(?:PATH|HOME|SHELL|USER|USERNAME|LANG|PWD|TMP|TEMP|TMPDIR|NODE_OPTIONS|TERM|TZ|SystemRoot|ComSpec|CI|NO_COLOR|FORCE_COLOR|APPDATA|LOCALAPPDATA|USERPROFILE|(?:XDG|GITHUB|RUNNER)_\w+)$/;
const exported_name = /^env_/;
const flag_name = /^feature_/;
const public_secret = /^(?:VITE|NEXT_PUBLIC|EXPO_PUBLIC|REACT_APP|PUBLIC)_\w*(?:SECRET|PASSWORD|PRIVATE_KEY)(?:_KEY)?$/;

const read_message = '환경 값은 config/env.ts에서 읽어 env_ 상수로 가져옵니다. 예: import {env_api_url} from "@/config/env";';
const fallback_message = '없는 키를 리터럴로 덮지 않고 드러냅니다. 예: if (!process.env.API_URL) throw new Error("API_URL");';
const name_message = "config/env.ts는 env_로 시작하는 상수를 내보냅니다. 예: export const env_api_url = import.meta.env.VITE_API_URL;";
const flag_message =
	'기능 플래그는 config/feature.ts에 두고 env_ 값에서 만듭니다. 예: export const feature_new_chart = env_new_chart === "on";';
const secret_message = "비밀값은 클라이언트에 노출되는 접두사로 읽지 않고 서버에서만 접두사 없이 읽습니다. 예: process.env.API_SECRET";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값이 없을 때를 덮는 자리
//
// read     환경 값을 읽는 식입니다.
// literal  값이 없을 때 대신 넣는 식입니다.
// key      읽는 식에서 키를 알 수 없을 때의 키입니다. 운영체제의 키는 덮는 자리가 아닙니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Cover {
	read: Node;
	literal: Node;
	key: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 환경 값의 키 조회
//
// @desc  process.env와 import.meta.env의 키를 읽는 식인 경우 키의 글을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readEnvKey = (node: Node, source: string): string | undefined => {
	if (node.type !== "MemberExpression" || !env_root.test(source.slice(node.object.start, node.object.end))) return undefined;

	const text = source.slice(node.property.start, node.property.end);

	return node.computed ? text.replace(/^["'`]|["'`]$/g, "") : text;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값을 쓰는 대상의 목록 조회
//
// @desc        대입과 delete의 대상을 반환합니다.
// @constraint  환경 값을 쓰는 것은 읽기가 아닙니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listWritten = (node: Node): Node[] => {
	if (node.type === "AssignmentExpression") return [node.left as Node];

	return node.type === "UnaryExpression" && node.operator === "delete" ? [node.argument] : [];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 운영체제와 CI의 키만 담은 스키마의 판정
//
// @desc  객체를 받아 만든 스키마의 키가 모두 운영체제와 CI의 값인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const holdsSystemKeys = (schema: Node | undefined, source: string): boolean => {
	if (schema?.type !== "CallExpression") return false;

	const {callee} = schema;
	if (callee.type === "MemberExpression" && callee.object.type === "CallExpression") return holdsSystemKeys(callee.object, source);

	const [shape] = schema.arguments;
	if (shape?.type !== "ObjectExpression" || shape.properties.length === 0) return false;

	return shape.properties.every(
		(property) =>
			property.type === "Property" &&
			system_key.test(property.key.type === "Literal" ? String(property.key.value) : source.slice(property.key.start, property.key.end)),
	);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 환경 값을 읽는 위치의 목록 조회
//
// @desc        키를 읽는 식, process.env를 구조분해하는 선언, 통째로 parse하는 호출을 반환합니다.
// @constraint  운영체제, 터미널, CI 실행기가 정하는 값은 프로젝트의 설정이 아니므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listReads = (nodes: Node[], source: string): Node[] => {
	const written = new Set(nodes.flatMap(listWritten));
	const declared = nodes.flatMap((node): [string, Node][] =>
		node.type === "VariableDeclarator" && node.id.type === "Identifier" && node.init ? [[node.id.name, node.init]] : [],
	);

	return nodes.filter((node) => {
		if (node.type === "VariableDeclarator") {
			return node.id.type === "ObjectPattern" && !!node.init && env_root.test(source.slice(node.init.start, node.init.end));
		}
		if (node.type === "CallExpression") {
			const {callee} = node;
			const isParse =
				callee.type === "MemberExpression" && callee.property.type === "Identifier" && parser_method.test(callee.property.name);
			if (!isParse || !node.arguments.some((argument) => env_root.test(source.slice(argument.start, argument.end)))) return false;

			const {object} = callee;

			const schemas = object.type === "Identifier" ? declared.filter(([name]) => name === object.name).map(([, init]) => init) : [object];

			return !schemas.some((schema) => holdsSystemKeys(schema, source));
		}

		const key = readEnvKey(node, source);

		return key !== undefined && !system_key.test(key) && !written.has(node);
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값을 감싼 식의 안쪽 조회
//
// @desc     형 변환, 글을 다듬는 메서드, 선택적 접근으로 감싼 식의 안쪽 식을 반환합니다.
// @example  (Number(process.env.PORT)) → process.env.PORT
// -----------------------------------------------------------------------------------------------------------------------------------------
const unwrap = (node: Node): Node => {
	if (node.type === "ChainExpression" || node.type === "TSNonNullExpression") return unwrap(node.expression);
	if (node.type === "TSAsExpression" || node.type === "TSSatisfiesExpression") return unwrap(node.expression);
	if (node.type !== "CallExpression") return node;

	const [first] = node.arguments;

	if (node.callee.type === "Identifier" && wrapping_call.test(node.callee.name)) return first ? unwrap(first as Node) : node;

	return node.callee.type === "MemberExpression" ? unwrap(node.callee.object as Node) : node;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값이 없을 때를 덮는 자리의 목록 조회
//
// @desc  `??`, `||`, `??=`, 삼항, 구조분해 기본값에서 읽는 식과 대신 넣는 값을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listCovers = (node: Node, source: string): Cover[] => {
	if (node.type === "LogicalExpression" && node.operator !== "&&") return [{read: node.left, literal: node.right, key: "PATH"}];
	if (node.type === "AssignmentExpression" && node.operator === "??=") return [{read: node.left as Node, literal: node.right, key: "PATH"}];
	if (node.type === "ConditionalExpression") return [{read: node.test, literal: node.alternate, key: "PATH"}];
	if (node.type !== "VariableDeclarator" || node.id.type !== "ObjectPattern" || !node.init) return [];
	if (!env_root.test(source.slice(node.init.start, node.init.end))) return [];

	return node.id.properties.flatMap((property) => {
		if (property.type !== "Property" || property.value.type !== "AssignmentPattern" || property.key.type !== "Identifier") return [];

		return [{read: property.key, literal: property.value.right, key: property.key.name}];
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 리터럴 값의 판정
//
// @desc        null이 아닌 리터럴이나 `${…}`가 없는 템플릿인 경우 참을 반환합니다.
// @constraint  null은 값이 없음을 그대로 나타내므로 덮는 값이 아닙니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isLiteralValue = (node: Node): boolean =>
	(node.type === "Literal" && node.value !== null) || (node.type === "TemplateLiteral" && node.expressions.length === 0);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 환경 값을 리터럴로 덮는 위반 조회
//
// @desc  환경 값이 없을 때 리터럴을 대신 넣는 식을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listFallbacks = (nodes: Node[], source: string): Fault[] =>
	nodes.flatMap((node) =>
		listCovers(node, source).some(
			(cover) => !system_key.test(readEnvKey(unwrap(cover.read), source) ?? cover.key) && isLiteralValue(cover.literal),
		)
			? [{start: node.start, message: fallback_message}]
			: [],
	);

// -----------------------------------------------------------------------------------------------------------------------------------------
// config/env.ts의 이름 위반 조회
//
// @desc  env_로 시작하지 않는 이름으로 내보낸 값을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listNames = (statement: Node): Fault[] => {
	if (statement.type !== "ExportNamedDeclaration" || statement.declaration?.type !== "VariableDeclaration") return [];

	return statement.declaration.declarations
		.filter((declarator) => declarator.id.type === "Identifier" && !exported_name.test(declarator.id.name))
		.map((declarator) => {
			const isFlag = declarator.id.type === "Identifier" && flag_name.test(declarator.id.name);

			return {start: declarator.start, message: isFlag ? flag_message : name_message};
		});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 환경 값 읽기의 검사
//
// @desc  config/env.ts 밖의 환경 값 읽기, 리터럴 대체값, 노출되는 비밀값을 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	const nodes = listNodes(file.program);
	const secrets = nodes
		.filter((node) => public_secret.test(readEnvKey(node, file.source) ?? ""))
		.map((node) => ({start: node.start, message: secret_message}));
	const fallbacks = listFallbacks(nodes, file.source);

	if (env_file.test(file.path)) {
		const names = (file.program?.body ?? []).flatMap((statement) => listNames(statement as Node));

		return [...secrets, ...fallbacks, ...names];
	}
	if (tool_config.test(file.path)) return secrets;
	if (isTestFile(file.path)) return [...secrets, ...fallbacks];

	const reads = listReads(nodes, file.source).map((node) => ({start: node.start, message: read_message}));

	return [...secrets, ...fallbacks, ...reads];
};
