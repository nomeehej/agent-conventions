import type {Node} from "oxc-parser";

import {findValue, listImports, readName} from "../../check-kit/match.ts";
import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {visitNodes} from "../../check-kit/tree.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 엔드포인트 테스트 검사의 상수
//
// case_file       사례를 적는 테스트 파일입니다. 서버를 여는 지원 파일은 E2E가 쓰므로 제외합니다.
// e2e_file        서버를 실행하는 것이 대상인 E2E 테스트입니다.
// handler_source  핸들러를 적는 파일의 경로입니다. MSW의 handler 파일은 포함하지 않습니다.
// handler_name    핸들러의 이름입니다.
//
// @constraint  `websocket`을 설정한 `serve`는 전송 자체가 대상이므로 포트를 열 수 있습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const case_file = /\.(?:test|spec)\.[cm]?tsx?$/;
const e2e_file = /\.e2e\.|(?:^|\/)e2e\//;
const handler_source = /\.(?:route|controller)(?:\.[cm]?[jt]s)?$/;
const handler_name = /Handler$/;
const messages = {
	port: '엔드포인트 테스트는 포트를 열지 않고 프로세스 안에서 부릅니다. 예: const response = await app.request("/orders")',
	handler: 'handler를 직접 부르지 않고 조립한 앱으로 부릅니다. 예: await app.request("/orders", {headers: {cookie}})',
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 엔드포인트 테스트의 검사
//
// @desc  포트를 여는 호출과 handler의 직접 호출을 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = ({path, source, program}) => {
	if (program === undefined || !case_file.test(path) || e2e_file.test(path)) return [];

	const imports = listImports(program);
	const isAssembled = imports.some(({name}) => name === "createApp");
	const handlers = new Set(
		imports.filter(({source, name}) => handler_source.test(source) && handler_name.test(name)).map(({name}) => name),
	);
	const isSocket = imports.some(({name}) => /^(?:injectWebSocket|createNodeWebSocket)$/.test(name)) || /\binjectWebSocket\b/.test(source);
	const faults: Fault[] = [];

	visitNodes<Node>(program, (node) => {
		if (node.type !== "CallExpression") return;

		const name = readName(node.callee);

		if (handlers.has(name)) faults.push({start: node.start, message: messages.handler});
		if (!isAssembled) return;

		const [options] = node.arguments;
		const isServed =
			/^(?:Bun\.)?serve$/.test(name) && findValue(options, "fetch") !== undefined && findValue(options, "websocket") === undefined;

		if (!isSocket && (isServed || name === "app.listen")) faults.push({start: node.start, message: messages.port});
	});

	return faults;
};
