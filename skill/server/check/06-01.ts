import type {CallExpression, Node, Program} from "oxc-parser";

import {findValue, isTestPath, listImports, readMethod, readName} from "../../check-kit/match.ts";
import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {visitNodes} from "../../check-kit/tree.ts";
import {listExports} from "./exports.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 조립과 시작 검사의 상수
//
// entry_file     서버를 시작하는 파일과 한 번 실행하는 스크립트입니다. 이 파일에는 시작하는 일을 둡니다.
// server_layer   서버의 층이 있는 폴더입니다. 타이머, 종료 신호, DB 연결은 이 폴더와 `app.ts`에서만 찾습니다.
// app_file       앱을 조립하는 파일입니다.
// server_source  `app.ts`가 서버의 것인지 판단하는 글입니다. 화면의 `app.ts`를 제외합니다.
// database_call  DB 연결을 만드는 호출입니다.
// query_call     타이머에서 직접 실행한 SQL의 호출입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const entry_file = /(?:^|\/)(?:main\.ts$|scripts?\/)|\.config\.[cm]?ts$/;
const server_layer = /(?:^|\/)(?:module|http|database)\//;
const app_file = /(?:^|\/)app\.ts$/;
const server_source = /\bcreateApiRouter\b|\bnew (?:OpenAPI)?Hono\b|from ["'](?:@hono\/|hono)/;
const database_call = /^(?:createDatabase|drizzle|postgres|new (?:pg\.)?Pool)$/;
const query_call = /^(?:database|db|transaction|tx)\.(?:select|insert|update|delete|execute|query)\b/;
const stop_signal = /^SIG(?:INT|TERM|HUP|QUIT|USR2)$/;
const messages = {
	exports: "app.ts는 createApp만 내보내고 시작하는 일은 main.ts에 둡니다. 예: export const createApp = (database) => app",
	port: "포트는 main.ts에서 엽니다. 예: serve({fetch: createApp(database).fetch, port: env_port})",
	timer: "타이머와 종료 신호는 main.ts에 두고 service 하나를 부릅니다. 예: setInterval(sweepSessions, session_sweep_ms)",
	database: "DB 연결은 main.ts에서 만들어 넘깁니다. 예: createApp(createDatabase(env_database_url))",
	query: "타이머는 SQL을 적지 않고 service 하나를 부릅니다. 예: expireSessions(database, {now: dayjs().toDate()})",
	caught: "타이머는 실패를 잡아 기록합니다. 예: expireSessions(database, {now}).catch((error: unknown) => logError({place, error}))",
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함수 밖에서 실행되는 노드의 위치
//
// @desc  파일을 가져올 때 바로 실행되는 호출과 생성의 시작 위치를 모아 반환하며, 함수의 안은 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listTopStarts = (program: Program): Set<number> => {
	const ranges: {start: number; end: number}[] = [];
	const starts: number[] = [];
	visitNodes<Node>(program, (node) => {
		if (/^(?:ArrowFunctionExpression|FunctionDeclaration|FunctionExpression)$/.test(node.type)) ranges.push(node);
		if (node.type === "CallExpression" || node.type === "NewExpression") starts.push(node.start);
	});

	return new Set(starts.filter((start) => !ranges.some((range) => range.start <= start && start < range.end)));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 포트를 여는 호출의 판정
//
// @desc  Hono의 `serve({fetch, …})`, Bun과 Deno의 `serve`인 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isServe = (call: CallExpression, isHonoServe: boolean): boolean => {
	const name = readName(call.callee);
	const [options] = call.arguments;

	if (name === "Bun.serve" || name === "Deno.serve") return true;

	return name === "serve" && (isHonoServe || findValue(options, "fetch") !== undefined);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름이 있는 함수의 조회
//
// @desc  `setInterval(sweep, …)`처럼 이름으로 전달한 콜백을 찾도록, 파일에 선언한 함수를 이름마다 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listNamedFunctions = (program: Program): Map<string, Node> => {
	const functions = new Map<string, Node>();
	visitNodes<Node>(program, (node) => {
		if (node.type === "FunctionDeclaration" && node.id !== null) functions.set(node.id.name, node);
		if (node.type === "VariableDeclarator" && node.init !== null) functions.set(readName(node.id), node.init);
	});

	return functions;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 타이머의 할 일 확인
//
// @desc        타이머의 콜백에 적은 SQL과 실패를 잡지 않는 `async` 콜백을 위반으로 반환합니다.
// @constraint  `try`나 `.catch`가 하나라도 있는 콜백은 실패를 잡는 것으로 처리합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findTimerFaults = (timer: CallExpression, functions: Map<string, Node>): Fault[] => {
	const [first] = timer.arguments;
	const callback = first?.type === "Identifier" ? functions.get(first.name) : first;
	if (callback?.type !== "ArrowFunctionExpression" && callback?.type !== "FunctionExpression" && callback?.type !== "FunctionDeclaration") {
		return [];
	}

	const queries: number[] = [];
	let isCaught = false;
	visitNodes<Node>(callback, (node) => {
		const isHandled = node.type === "CallExpression" && readMethod(node) === "then" && node.arguments.length > 1;

		if (node.type === "TryStatement" || readMethod(node) === "catch" || isHandled) isCaught = true;
		if (node.type === "CallExpression" && query_call.test(readName(node.callee))) queries.push(node.start);
	});

	return [
		...queries.map((start) => ({start, message: messages.query})),
		...(callback.async && !isCaught ? [{start: timer.start, message: messages.caught}] : []),
	];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 시작 파일이 아닌 서버 파일의 확인
//
// @desc        포트, 타이머, 종료 신호, DB 연결을 시작하는 호출을 위반으로 반환합니다.
// @constraint  `app.ts`에서는 함수 안의 호출도 알리고, 그 밖의 파일에서는 가져올 때 실행되는 타이머와 연결만 알립니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findStarts = (path: string, program: Program, isServerApp: boolean): Fault[] => {
	const isApp = app_file.test(path);
	const isServer = (isApp && isServerApp) || server_layer.test(path);
	const isHonoServe = listImports(program).some(({source, name}) => source === "@hono/node-server" && name === "serve");
	const tops = listTopStarts(program);
	const functions = listNamedFunctions(program);
	let connectedUntil = 0;
	const faults: Fault[] = [];

	visitNodes<Node>(program, (node) => {
		if (node.type !== "CallExpression" && node.type !== "NewExpression") return;

		const name = node.type === "NewExpression" ? `new ${readName(node.callee)}` : readName(node.callee);
		const isAtImport = isApp || tops.has(node.start);
		const isPort = node.type === "CallExpression" && (isServe(node, isHonoServe) || (isApp && /^(?:app|server)\.listen$/.test(name)));
		const [first] = node.arguments;
		const isSignal = /^process\.(?:on|once)$/.test(name) && first?.type === "Literal" && stop_signal.test(String(first.value));

		if (isPort) faults.push({start: node.start, message: messages.port});
		if (!isServer) return;

		if (isSignal || (name === "setInterval" && isAtImport)) faults.push({start: node.start, message: messages.timer});
		if (database_call.test(name) && isAtImport && node.start >= connectedUntil) {
			connectedUntil = node.end;
			faults.push({start: node.start, message: messages.database});
		}
		if (name === "setInterval" && isAtImport && node.type === "CallExpression") faults.push(...findTimerFaults(node, functions));
	});

	return faults;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 조립과 시작의 검사
//
// @desc  시작 파일 밖에서 시작하는 일과 타이머의 결함을 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = ({path, source, program}) => {
	if (program === undefined || isTestPath(path)) return [];
	if (entry_file.test(path)) {
		const timers: Fault[] = [];
		const functions = listNamedFunctions(program);
		visitNodes<Node>(program, (node) => {
			if (node.type === "CallExpression" && readName(node.callee) === "setInterval") timers.push(...findTimerFaults(node, functions));
		});

		return timers;
	}

	const isServerApp = app_file.test(path) && server_source.test(source);
	const extra = isServerApp ? listExports(program).filter(({name, isType}) => !isType && name !== "createApp") : [];

	return [...extra.map(({start}) => ({start, message: messages.exports})), ...findStarts(path, program, isServerApp)];
};
