import type {CallExpression, Node, Program} from "oxc-parser";

import {findValue, isTestPath, listImports, readMethod, readName, readText} from "../../check-kit/match.ts";
import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {visitNodes} from "../../check-kit/tree.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 미처리 요청 검사의 상수
//
// setup_file    테스트를 준비하는 설정 파일입니다. 개발 중인 앱의 `setup-worker.ts`는 포함하지 않습니다.
// option_keys   미처리 요청의 처리를 정하는 설정입니다. `onUnhandledFrame`은 MSW 3.x의 이름입니다.
// ignored_mode  미처리 요청이 테스트를 실패시키지 않는 값입니다.
// mock_source   mock 서버를 내보내는 파일의 경로입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const setup_file = /(?:^|\/)(?:(?:vitest|jest|test)[.-]?setup|setup(?:[.-]?tests?)?)\.[cm]?tsx?$/i;
const option_keys = ["onUnhandledRequest", "onUnhandledFrame"];
const ignored_mode = /^(?:bypass|warn)$/;
const mock_source = /msw|mocks?\//i;
const server_name = /^(?:server|worker|mswServer|mockServer|mockWorker)$/;
const message = '처리되지 않은 요청은 테스트를 실패시켜야 합니다. 예: server.listen({onUnhandledRequest: "error"})';

// -----------------------------------------------------------------------------------------------------------------------------------------
// mock 서버 이름의 조회
//
// @desc  `setupServer(…)`나 `setupWorker(…)`의 결과를 담은 이름과, mock 파일에서 가져온 이름을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const collectServers = (program: Program): Set<string> => {
	const imports = listImports(program);
	const servers = new Set(imports.filter(({source, name}) => mock_source.test(source) && server_name.test(name)).map(({name}) => name));

	visitNodes<Node>(program, (node) => {
		const isAssigned = node.type === "AssignmentExpression";
		if (!isAssigned && node.type !== "VariableDeclarator") return;

		const [target, value] = isAssigned ? [node.left, node.right] : [node.id, node.init];
		if (value?.type !== "CallExpression") return;

		if (/^(?:setupServer|setupWorker)$/.test(readName(value.callee))) servers.add(readName(target as Node));
	});

	return servers;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실패로 연결하지 않는 콜백의 판정
//
// @desc  본문이 비었거나 `print.warning()`만 부르는 함수인 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isSilent = (node: Node): boolean => {
	if (node.type !== "ArrowFunctionExpression" && node.type !== "FunctionExpression") return false;
	if (node.body?.type !== "BlockStatement") return false;

	return node.body.body.every((statement) => statement.type === "ExpressionStatement" && readMethod(statement.expression) === "warning");
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 설정 없이 시작하는 mock 서버의 판정
//
// @desc        MSW의 기본값인 경고로 시작하는 `listen()`이나 설정이 없는 `listen({…})`인 경우, 참을 반환합니다.
// @constraint  설정을 변수나 전개로 전달한 호출은 값을 알 수 없으므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isDefaultStart = (call: CallExpression, servers: Set<string>): boolean => {
	const method = readMethod(call);
	if (method !== "listen" && method !== "start") return false;
	if (call.callee.type !== "MemberExpression" || !servers.has(readName(call.callee.object))) return false;

	const [options] = call.arguments;
	if (options === undefined) return true;
	if (options.type !== "ObjectExpression") return false;

	const isSpread = options.properties.some((property) => property.type === "SpreadElement");

	return !isSpread && option_keys.every((key) => findValue(options, key) === undefined);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 미처리 요청의 검사
//
// @desc  mock에 없는 요청이 테스트를 실패시키지 않는 설정을 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = ({path, program}) => {
	if (program === undefined || !(isTestPath(path) || setup_file.test(path))) return [];

	const servers = collectServers(program);
	const faults: Fault[] = [];

	visitNodes<Node>(program, (node) => {
		if (node.type === "ObjectExpression") {
			for (const value of option_keys.flatMap((key) => findValue(node, key) ?? [])) {
				if (ignored_mode.test(readText(value) ?? "") || isSilent(value)) faults.push({start: value.start, message});
			}
		}
		if (node.type === "CallExpression" && isDefaultStart(node, servers)) faults.push({start: node.start, message});
	});

	return faults;
};
