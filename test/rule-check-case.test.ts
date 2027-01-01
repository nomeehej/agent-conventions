import assert from "node:assert/strict";
import test from "node:test";
import {parseSync} from "oxc-parser";

import {readCheckedFile} from "../skill/check-kit/parser.ts";
import type {RuleCheck} from "../skill/check-kit/rules.ts";
import {findFaults as findConstantFaults} from "../skill/comment/check/01-03.ts";
import {findFaults as findModuleFaults} from "../skill/server/check/01-02.ts";
import {findFaults as findContractFaults} from "../skill/server/check/03-06.ts";
import {findFaults as findStartFaults} from "../skill/server/check/06-01.ts";
import {findFaults as findLocatorFaults} from "../skill/testing/check/05-01.ts";
import {findFaults as findRequestFaults} from "../skill/testing/check/06-02.ts";
import {findFaults as findEndpointFaults} from "../skill/testing/check/10-01.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사 사례
//
// hit_mark  검사가 잡아야 하는 줄의 끝에 적는 표시입니다. 표시가 없는 줄은 규칙이 허용하는 코드입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const hit_mark = "// hit";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 표시와 검사 결과의 비교
//
// @desc  코드를 파일 하나로 검사하고, 위반이 있는 줄과 표시가 있는 줄의 번호가 같은지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const assertHits = (findFaults: RuleCheck, path: string, lines: string[]): void => {
	const code = `${lines.join("\n")}\n`;
	const faults = findFaults(readCheckedFile(path, code, parseSync));
	const hits = [...new Set(faults.map(({start}) => code.slice(0, start).split("\n").length))];
	const marked = lines.flatMap((line, index) => (line.endsWith(hit_mark) ? [index + 1] : []));

	assert.deepEqual(
		hits.toSorted((left, right) => left - right),
		marked,
		path,
	);
};

test("a file that holds several types is not named after one of them", () => {
	assertHits(findModuleFaults, "src/module/order/_type/order-event.ts", [
		"export type OrderPlaced = {id: string};",
		"export type OrderCanceled = {id: string};",
	]);
});

test("a prefix of app.route is reported also when it is not a literal", () => {
	assertHits(findContractFaults, "src/app.ts", [
		"app.route(order_base, createOrderRoute(database)); // hit",
		'app.route("/", createOrderRoute(database));',
		'app.route("/api", createOrderRoute(database).use(log)); // hit',
	]);
});

test("a contract that a helper receives or builds is not a constant outside its handler", () => {
	assertHits(findContractFaults, "src/http/add-route.ts", [
		"export const createApiRoute = (config: Config) => {",
		"\tconst route = createRoute({...config});",
		"\treturn {...route};",
		"};",
		"export const addRoute = (router: Router, contract: Contract, handler: Handler) => router.openapi(contract, handler);",
	]);
});

test("a timer is checked through a named callback, and the app of a screen is not a server", () => {
	assertHits(findStartFaults, "src/main.ts", [
		"const sweep = async () => {",
		"\tawait database.delete(sessionTable); // hit",
		"};",
		"setInterval(sweep, session_sweep_ms); // hit",
		"setInterval(async () => {",
		"\tawait expireSessions().then(undefined, logError);",
		"}, session_sweep_ms);",
	]);
	assertHits(findStartFaults, "web/src/app.ts", ["setInterval(() => app.refresh(), 1000);"]);
});

test("an index is allowed only on the row, and a CSS class is allowed on what is measured", () => {
	assertHits(findLocatorFaults, "test/order/order.e2e.spec.ts", [
		'import {expect, test} from "@playwright/test";',
		'test("a", async ({page}) => {',
		'\tawait page.getByRole("row", {name: "a"}).getByRole("button").last().click(); // hit',
		'\tawait page.getByTestId("order-row").nth(1).click();',
		'\tconst orders = page.getByRole("row");',
		"\tconst secondOrder = orders.nth(1);",
		"\tawait secondOrder.click();",
		'\tawait findRows(page).nth(0).getByRole("cell").first().click();',
		"\tawait arrowButtons.last().click(); // hit",
		"\tawait panelControls.last().focus();",
		'\tawait page.locator(".orderCard").hover();',
		'\tawait page.locator(".orderCard").dragTo(target); // hit',
		'\tconst scroller = page.locator(".orderPanel");',
		'\tawait scroller.getByRole("link", {name: "a"}).click();',
		"\tawait scroller.evaluate((element) => element.scrollTop);",
		'\tawait expect(page.locator(".orderBadge")).toHaveCSS("width", "1px");',
		"\tfor (let index = 0; index < 3; index += 1) await page.getByRole('switch').nth(index).click();",
		"});",
		'test("b", async ({page}) => {',
		"\tfor (const scroller of panels) await scroller.click();",
		"});",
	]);
});

test("the worker of a development app and a mock that is not MSW are not a test setup", () => {
	assertHits(findRequestFaults, "src/mock/setup-worker.ts", ['worker.start({onUnhandledRequest: "bypass"});']);
	assertHits(findRequestFaults, "test/order/order.test.ts", [
		'import {mockMailServer} from "@test/_fixture/mock-mail-server";',
		"mockMailServer.start();",
		"server.listen({onUnhandledRequest: (request, print) => { print.warning(); }}); // hit",
		"server.listen({onUnhandledRequest: () => {}}); // hit",
		"let late;",
		"late = setupServer();",
		"late.listen(); // hit",
	]);
});

test("a port is allowed for a WebSocket and for the support file of an E2E test", () => {
	assertHits(findEndpointFaults, "test/_fixture/start-app-server.ts", [
		'import {createApp} from "@/app";',
		"export const startAppServer = () => serve({fetch: createApp().fetch, port: 0});",
	]);
	assertHits(findEndpointFaults, "test/live/live.route.test.ts", [
		'import {createApp} from "@/app";',
		"const server = serve({fetch: createApp().fetch});",
		"injectWebSocket(server);",
	]);
	assertHits(findEndpointFaults, "test/order/order.route.test.ts", [
		'import {createApp} from "@/app";',
		'import {cancelOrderHandler} from "@/module/order/order.route.ts";',
		"Bun.serve({fetch: createApp().fetch}); // hit",
		"cancelOrderHandler(context); // hit",
	]);
});

test("a value with a one-word name is not a constant, and an upper-case reference is one", () => {
	assertHits(findConstantFaults, "src/order.ts", [
		'const state = {folder: "", file: ""};',
		"const front = {proxy: undefined};",
		"const day_ms = 5;",
		"",
		"const WEEK_MS = 7 * DAY_MS; // hit",
	]);
});
