import type {CallExpression, Node, Program} from "oxc-parser";

import {findValue, isTestPath, listImports, readMethod, readName, readText} from "../../check-kit/match.ts";
import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {visitNodes} from "../../check-kit/tree.ts";
import {isSameName, listExports} from "./exports.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// HTTP 계약 검사의 상수
//
// route_file      핸들러를 적는 파일입니다.
// partial_path    주소의 첫 명사가 없는 path입니다. `/` 하나는 전체 주소일 수 있어 제외합니다.
// created_route   모듈의 route를 만드는 함수의 이름입니다.
// schema_builder  객체 스키마를 새로 만드는 호출입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const route_file = /(?:^|\/)([^/]+)\.route\.ts$/;
const partial_path = /^\/[{:]/;
const created_route = /^create\w*Routes?$/;
const schema_builder = /^z\.(?:object|strictObject|looseObject)$/;
const lifted_contract = "HTTP 계약은 상수로 빼지 않고 .openapi의 첫 인자에 적습니다. 예: .openapi(createApiRoute({…}), 핸들러)";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일의 계약 호출
//
// contracts   `createApiRoute(…)`와 zod-openapi의 `createRoute(…)` 호출입니다.
// connects    `.openapi(계약, 핸들러)` 호출입니다.
// mounts      `.route(앞부분, create…Route(…))` 호출입니다.
// schemas     객체 스키마를 만드는 호출입니다.
// statements  `router.openapi(…);`처럼 호출 하나가 문장인 위치입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface RouteCalls {
	contracts: CallExpression[];
	connects: CallExpression[];
	mounts: CallExpression[];
	schemas: CallExpression[];
	statements: {owner: string; start: number}[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이어 부른 호출의 시작 이름
//
// @desc  `router.openapi(…).openapi(…)`에서 `router`를 반환하며, 함수 호출에서 시작하면 빈 문자열입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readOwner = (node: Node): string =>
	node.type === "CallExpression" && node.callee.type === "MemberExpression" ? readOwner(node.callee.object) : readName(node);

// -----------------------------------------------------------------------------------------------------------------------------------------
// route를 만든 함수의 이름 조회
//
// @desc  `createOrderRoute(database).use(…)`처럼 이어 부른 호출에서 처음 부른 함수의 이름을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readCreator = (call: CallExpression): string =>
	call.callee.type === "MemberExpression" && call.callee.object.type === "CallExpression"
		? readCreator(call.callee.object)
		: readName(call.callee);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일의 계약 호출 수집
//
// @desc  계약을 만드는 호출, 연결하는 호출, 앞부분을 붙이는 호출, 스키마를 만드는 호출을 모아 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const collectCalls = (program: Program): RouteCalls => {
	const imported = listImports(program).filter(({source}) => source === "@hono/zod-openapi");
	const isZodRoute = imported.some(({name}) => name === "createRoute");
	const calls: RouteCalls = {contracts: [], connects: [], mounts: [], schemas: [], statements: []};

	visitNodes<Node>(program, (node) => {
		if (node.type === "ExpressionStatement" && readMethod(node.expression) === "openapi") {
			calls.statements.push({owner: readOwner(node.expression), start: node.start});
		}
		if (node.type !== "CallExpression") return;

		const name = readName(node.callee);
		const method = readMethod(node);
		const [first, second] = node.arguments;

		if (name === "createApiRoute" || (name === "createRoute" && isZodRoute)) calls.contracts.push(node);
		if (method === "openapi" && second !== undefined && second.type !== "ObjectExpression") calls.connects.push(node);
		if (method === "route" && first !== undefined && second?.type === "CallExpression") {
			if (created_route.test(readCreator(second))) calls.mounts.push(node);
		}
		if (schema_builder.test(name)) calls.schemas.push(node);
	});

	return calls;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일 최상위 상수의 값 위치
//
// @desc  함수 밖에서 선언한 변수의 값이 시작하는 위치를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listConstantStarts = (program: Program): Set<number> =>
	new Set(
		program.body.flatMap((statement) => {
			const declaration = statement.type === "ExportNamedDeclaration" ? statement.declaration : statement;
			if (declaration?.type !== "VariableDeclaration") return [];

			return declaration.declarations.flatMap(({init}) => (init === null ? [] : [init.start]));
		}),
	);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함수 인자의 이름 조회
//
// @desc  파일에 있는 함수의 인자 이름을 모두 반환하며, 인자로 받은 계약은 상수로 뺀 것으로 처리하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listParameterNames = (program: Program): Set<string> => {
	const names = new Set<string>();
	visitNodes<Node>(program, (node) => {
		if (node.type !== "ArrowFunctionExpression" && node.type !== "FunctionDeclaration" && node.type !== "FunctionExpression") return;

		for (const parameter of node.params) if (parameter.type === "Identifier") names.add(parameter.name);
	});

	return names;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상수로 뺀 계약의 조회
//
// @desc     `.openapi`의 첫 인자가 아닌 계약과, 다른 파일에서 가져온 계약을 연결한 호출을 위반으로 반환합니다.
// @caution  이 파일에서 상수로 뺀 계약은 만든 위치에서 한 번만 알립니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findLiftedContracts = (program: Program, {contracts, connects}: RouteCalls): Fault[] => {
	const firsts = new Set(connects.map((call) => call.arguments[0]?.start));
	const declared = new Map<number, string>();
	visitNodes<Node>(program, (node) => {
		if (node.type === "VariableDeclarator" && node.init !== null) declared.set(node.init.start, readName(node.id));
	});

	const parameters = listParameterNames(program);
	const names = new Set(contracts.map((call) => declared.get(call.start)));
	const constants = listConstantStarts(program);
	const made = contracts.filter(
		(call) => !firsts.has(call.start) && (readName(call.callee) === "createApiRoute" || constants.has(call.start)),
	);
	const passed = connects.flatMap((call) => {
		const [contract] = call.arguments;
		const name = contract?.type === "SpreadElement" ? "" : readName(contract);

		return contract !== undefined && name !== "" && !names.has(name) && !parameters.has(name) ? [contract] : [];
	});

	return [...made, ...passed].map(({start}) => ({start, message: lifted_contract}));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주소를 나눠 적은 위치의 조회
//
// @desc  첫 명사가 없는 path와, 앞부분을 붙여 모듈의 route를 연결한 호출을 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findSplitPaths = ({contracts, mounts}: RouteCalls): Fault[] => {
	const paths = contracts.flatMap((call) => {
		const path = findValue(call.arguments[0], "path");
		const text = readText(path);

		return path !== undefined && text !== undefined && partial_path.test(text) ? [path] : [];
	});
	const prefixes = mounts.flatMap((call) => {
		const [prefix] = call.arguments;
		if (prefix === undefined || prefix.type === "SpreadElement") return [];

		return (readText(prefix) ?? readName(prefix)) === "/" ? [] : [prefix];
	});

	return [
		...paths.map(({start}) => ({start, message: 'path에는 주소 전체를 적습니다. 예: path: "/orders/{id}"'})),
		...prefixes.map(({start}) => ({
			start,
			message: '주소의 앞부분은 path에 적고 앞부분 없이 연결합니다. 예: app.route("/", createOrderRoute(database))',
		})),
	];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// route 파일의 결함 조회
//
// @desc  내보낸 함수의 이름, 나눠 부른 `.openapi`, 파일에 적은 객체 스키마를 확인하여 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findRouteFileFaults = (program: Program, stem: string, calls: RouteCalls): Fault[] => {
	const expected = `create-${stem}-route`;
	const shown = expected.replace(/-(\w)/g, (_match, letter: string) => letter.toUpperCase());
	const names = listExports(program).filter(({isType, value}) => {
		const kind = value?.type ?? "";

		return !isType && /^(?:ArrowFunctionExpression|FunctionDeclaration|FunctionExpression|CallExpression)$/.test(kind);
	});
	const seen = new Set<string>();
	const apart = calls.statements.filter(({owner}) => {
		const isAgain = owner !== "" && seen.has(owner);
		seen.add(owner);

		return isAgain;
	});

	return [
		...names
			.filter(({name}) => !isSameName(expected, name))
			.map(({start}) => ({start, message: `route 파일에서 내보내는 함수는 ${shown} 하나의 이름을 씁니다`})),
		...apart.map(({start}) => ({start, message: "여러 주소는 같은 router에 이어 부릅니다. 예: createApiRouter().openapi(…).openapi(…)"})),
		...calls.schemas.map(({start}) => ({
			start,
			message: "요청과 응답의 스키마는 <모듈>.schema.ts에 이름을 붙여 둡니다. 예: schema: orderSchema",
		})),
	];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// HTTP 계약의 검사
//
// @desc  계약을 적는 위치, 주소, 함수 이름이 맞지 않는 코드를 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = ({path, program}) => {
	if (program === undefined || isTestPath(path)) return [];

	const calls = collectCalls(program);
	const [, stem = ""] = route_file.exec(path) ?? [];
	const isRouteFile = stem !== "" && (calls.connects.length > 0 || calls.contracts.length > 0);

	return [
		...findLiftedContracts(program, calls),
		...findSplitPaths(calls),
		...(isRouteFile ? findRouteFileFaults(program, stem, calls) : []),
	];
};
