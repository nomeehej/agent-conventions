import assert from "node:assert/strict";
import test from "node:test";
import {parseSync} from "oxc-parser";

import {readCheckedFile} from "../skill/check-kit/parser.ts";
import type {RuleCheck} from "../skill/check-kit/rules.ts";
import {findFaults as findConstantFaults} from "../skill/comment/check/01-03.ts";
import {findFaults as findNameFaults} from "../skill/react/check/01-02.ts";
import {findFaults as findHookFaults} from "../skill/react/check/01-06.ts";
import {findFaults as findBindingFaults} from "../skill/react/check/02-01.ts";
import {findFaults as findOriginFaults} from "../skill/react/check/02-04.ts";
import {findFaults as findWrapperFaults} from "../skill/react/check/03-02.ts";
import {findFaults as findInlineFaults} from "../skill/react/check/05-03.ts";
import {findFaults as findPropsFaults} from "../skill/react/check/05-06.ts";
import {findFaults as findUpdaterFaults} from "../skill/react/check/08-04.ts";
import {findFaults as findHandlerFaults} from "../skill/react/check/09-01.ts";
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

test("a routed screen in a page folder and a handler of two events keep their names", () => {
	assertHits(findNameFaults, "src/page/order/order-history-page.tsx", ["export const OrderHistoryPage = () => <main />;"]);
	assertHits(findHandlerFaults, "src/component/ui/drop-area/_hook/use-drop.ts", [
		'import {useEffect} from "react";',
		"export const useDrop = (zone: HTMLElement) => {",
		"\tuseEffect(function watchDrag() {",
		"\t\tconst handleCardDragEnd = () => {};",
		"\t\tconst handleZoneOut = () => {}; // hit",
		'\t\tzone.addEventListener("dragend", handleCardDragEnd);',
		'\t\tzone.addEventListener("pointerdown", handleCardDragEnd);',
		'\t\tzone.addEventListener("pointerout", handleZoneOut);',
		"\t}, [zone]);",
		"};",
	]);
});

test("a function that does nothing and a call that gets no function are not inline handlers", () => {
	assertHits(findInlineFaults, "src/page/order/order-form.tsx", [
		"export const OrderForm = () => (",
		"\t<Form",
		"\t\tonClose={() => {}}",
		"\t\tonDiscard={() => undefined}",
		"\t\tonSubmit={form.handleSubmit(handleOrderSubmit)}",
		"\t\tonReset={form.handleSubmit((values) => save(values))} // hit",
		"\t/>",
		");",
	]);
});

test("a support file of a test and a wrapper of a query hook are not reported", () => {
	assertHits(findHookFaults, "src/hook/_fixture/use-order.ts", ["export const useOrder = (id: string) => id;"]);
	assertHits(findBindingFaults, "src/hook/use-order-query.ts", [
		"export const useOrderQuery = (id: string) => {",
		"\tconst result = useQuery(readOrderOptions(id));",
		"\treturn result;",
		"};",
	]);
});

test("a constant of an import and a value that changes later are not aliases of a response", () => {
	assertHits(findOriginFaults, "src/page/order/order-page.tsx", [
		'import {mutationKeys} from "@/constant/mutation-keys";',
		"const removeKey = mutationKeys.productRemove;",
		"export const OrderPage = () => {",
		"\tconst responseOrderList = useGetOrderList();",
		"\tlet nextPage = responseOrderList.data.page;",
		"\tnextPage += 1;",
		"\tconst orders = responseOrderList.data.items; // hit",
		"};",
	]);
});

test("a contract of the router and a type of the route module are not checked as ours", () => {
	assertHits(findWrapperFaults, "src/component/ui/route-error/route-error.tsx", [
		'import type {ErrorComponentProps} from "@tanstack/react-router";',
		"export const RouteError = (props: ErrorComponentProps) => <p />;",
	]);
	assertHits(findPropsFaults, "src/page/order/order-page.tsx", [
		'import type {Route} from "./+types/order";',
		"export default function OrderPage(props: Route.ComponentProps) {",
		"\treturn <main />;",
		"}",
	]);
	assertHits(findPropsFaults, "src/component/ui/card/card.tsx", [
		"export interface CardProps {label: string}",
		"const CardBase = (props: CardProps) => <p />;",
		"export const Card = memo(CardBase);",
	]);
});

test("a name that a parameter, a local or a catch declares again is not the state", () => {
	assertHits(findUpdaterFaults, "src/page/order/order-page.tsx", [
		"export const OrderPage = () => {",
		"\tconst [items, setItems] = useState<Item[]>([]);",
		'\tconst [error, setError] = useState("");',
		"\tconst handleItemsLoad = (items: Item[]) => setItems(items);",
		"\tconst handleReloadClick = async () => {",
		"\t\ttry {",
		"\t\t\tconst items = await fetchItems();",
		"\t\t\tsetItems(items);",
		"\t\t} catch (error) {",
		"\t\t\tsetError(String(error));",
		"\t\t}",
		"\t};",
		"\tconst handleAddClick = () => setItems([...items, createItem()]); // hit",
		"};",
	]);
});
