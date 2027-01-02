import assert from "node:assert/strict";
import test from "node:test";
import {parseSync} from "oxc-parser";

import {readCheckedFile} from "../skill/check-kit/parser.ts";
import type {RuleCheck} from "../skill/check-kit/rules.ts";
import {findFaults as findFallbackTextFaults} from "../skill/react/check/07-01.ts";
import {findFaults as findBodyFaults} from "../skill/testing/check/10-05.ts";
import {findFaults as findLocalValueFaults} from "../skill/typescript/check/03-08.ts";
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
import {findFaults as findRoleNameFaults} from "../skill/css/check/01-03.ts";
import {findFaults as findFileBlockFaults} from "../skill/css/check/02-01.ts";
import {findFaults as findClassNameFaults} from "../skill/css/check/03-01.ts";
import {findFaults as findStyleFaults} from "../skill/css/check/03-06.ts";
import {findFaults as findCssAssemblyFaults} from "../skill/css/check/03-07.ts";
import {findFaults as findGroupFaults} from "../skill/css/check/04-03.ts";
import {findFaults as findFallbackFaults} from "../skill/css/check/05-01.ts";
import {findFaults as findThemeFaults} from "../skill/css/check/05-04.ts";
import {findFaults as findPlaceFaults} from "../skill/css/check/06-01.ts";
import {findFaults as findWidthFaults} from "../skill/css/check/06-02.ts";
import {findFaults as findModuleFaults} from "../skill/server/check/01-02.ts";
import {findFaults as findContractFaults} from "../skill/server/check/03-06.ts";
import {findFaults as findStartFaults} from "../skill/server/check/06-01.ts";
import {findFaults as findLocatorFaults} from "../skill/testing/check/05-01.ts";
import {findFaults as findRequestFaults} from "../skill/testing/check/06-02.ts";
import {findFaults as findEndpointFaults} from "../skill/testing/check/10-01.ts";
import {findFaults as findTitleFaults} from "../skill/testing/check/02-01.ts";
import {findFaults as findSingleUseFaults} from "../skill/typescript/check/03-03.ts";
import {findFaults as findPickFaults} from "../skill/typescript/check/01-02.ts";
import {findFaults as findCallbackFaults} from "../skill/typescript/check/01-04.ts";
import {findFaults as findContractKindFaults} from "../skill/typescript/check/01-07.ts";
import {findFaults as findOwnerFaults} from "../skill/typescript/check/02-02.ts";
import {findFaults as findConstantNameFaults} from "../skill/typescript/check/02-03.ts";
import {findFaults as findEnvironmentFaults} from "../skill/typescript/check/02-06.ts";
import {findFaults as findArrowFaults} from "../skill/typescript/check/03-01.ts";
import {findFaults as findParameterFaults} from "../skill/typescript/check/03-02.ts";
import {findFaults as findAssemblyFaults} from "../skill/typescript/check/03-07.ts";
import {findFaults as findVerbFaults} from "../skill/typescript/check/03-09.ts";
import {findFaults as findSortFaults} from "../skill/typescript/check/04-01.ts";
import {findFaults as findChainFaults} from "../skill/typescript/check/04-03.ts";
import {findFaults as findClampFaults} from "../skill/typescript/check/04-06.ts";
import {findFaults as findDateFaults} from "../skill/typescript/check/04-07.ts";
import {findFaults as findFillFaults} from "../skill/typescript/check/05-01.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사 사례
//
// hit_mark  검사가 잡아야 하는 줄의 끝에 적는 표시입니다. CSS의 줄에는 `/* hit */`을 적습니다. 표시가 없는 줄은 규칙이 허용하는 코드입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const hit_mark = /(?:\/\/ hit|\/\* hit \*\/)$/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 표시와 검사 결과의 비교
//
// @desc  코드를 파일 하나로 검사하고, 위반이 있는 줄과 표시가 있는 줄의 번호가 같은지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const assertHits = (findFaults: RuleCheck, path: string, lines: string[]): void => {
	const code = `${lines.join("\n")}\n`;
	const faults = findFaults(readCheckedFile(path, code, parseSync));
	const hits = [...new Set(faults.map(({start}) => code.slice(0, start).split("\n").length))];
	const marked = lines.flatMap((line, index) => (hit_mark.test(line) ? [index + 1] : []));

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

test("a type that a union tells apart by a literal field stays a type", () => {
	assertHits(findContractKindFaults, "src/type/card.ts", [
		'export type CardEvent = {kind: "card"; cardId: string};',
		"export type Labelled = {(value: string): string; label: string};",
		"type Summary = {id: string}; // hit",
		"const findSummary = (id: string): Summary | undefined => summaries.get(id);",
		"type Row = {id: string};",
		"type Selection = Row | Group;",
	]);
});

test("the config files of a project root and a URL folder are not owner folders", () => {
	assertHits(findOwnerFaults, "app/web/config/env.ts", ["export const env_api_url = import.meta.env.VITE_API_URL;"]);
});

test("values that the system sets and a URL of a password page are not settings", () => {
	assertHits(findEnvironmentFaults, "src/util/run.ts", [
		"const color = process.env.FORCE_COLOR;",
		"const repository = process.env.GITHUB_REPOSITORY;",
		"process.env.API_URL = url;",
		"const token = process.env.API_TOKEN; // hit",
		"const port = Number(process.env.PORT) || 3000; // hit",
		"const reset = import.meta.env.VITE_PASSWORD_RESET_URL; // hit",
	]);
});

test("a function that a framework or a caller names keeps its shape", () => {
	assertHits(findArrowFaults, "src/util/run.stories.tsx", [
		"export const Basic = {render: function Render(args) { return <p>{args.label}</p>; }};",
		"export function Legacy() { if (!new.target) return new Legacy(); }",
		"export function readInput(call) { return JSON.parse(call.arguments); } // hit",
	]);
});

test("a signature that another contract sets takes its parameters as they are", () => {
	assertHits(findParameterFaults, "src/util/run.ts", [
		"const computeDelay = (attemptCount: number, elapsedMs: number) => attemptCount * elapsedMs;",
		"createClient({computeDelay});",
		"const compareRows = (first: Row, second: Row) => first.order - second.order;",
		"const join = (head: string[], ...rest: string[]) => head.concat(rest);",
		"function over(left: string, right: string): void;",
		"function over(left: unknown, right: unknown) {}",
		"const rename = (from: string, to: string) => send(from, to); // hit",
	]);
});

test("a field of another value with the same name is not the variable", () => {
	assertHits(findAssemblyFaults, "src/util/run.ts", [
		"const ids: string[] = [];",
		"for (const order of orders) for (const id of order.ids) ids.push(id); // hit",
	]);
});

test("a sort of search params and of a database query is not a sort of an array", () => {
	assertHits(findSortFaults, "src/util/run.ts", [
		"const query = new URLSearchParams(search);",
		"query.sort();",
		"collection.find().sort(sort_by_price);",
		"orders.sort(); // hit",
	]);
});

test("a const that keeps a value before it changes or narrows it for a callback stays", () => {
	assertHits(findChainFaults, "src/util/run.ts", [
		"const save = async (store: Store) => {",
		"\tconst startedVersion = store.version;",
		"\tawait store.write();",
		"\tif (store.version !== startedVersion) return;",
		"};",
		"const drain = (entry: Entry | undefined) => {",
		"\twhile (entry) { const title = entry.title; entry = entry.next; log(title); }",
		"};",
		"const listIds = (props: Props) => {",
		"\tconst user = props.session.user;",
		"\treturn user && props.rows.map((row) => row.owner === user.id);",
		"};",
		"const pageFixture = async ({page}, use) => { await use(page); };",
		"const boardTest = base.extend({board: pageFixture});",
		'Given("an open order", async ({page}) => { await page.goto("/"); });',
		"const readName = (user: User, rows: Row[]) => {",
		"\tconst name = user.name; // hit",
		'\treturn name === "" ? [] : rows.map((row) => row.name);',
		"};",
	]);
});

test("a time that is written with its offset is not a text to parse", () => {
	assertHits(findDateFaults, "src/util/run.test.ts", [
		'const now = new Date("2026-03-01T09:05:00+09:00");',
		'const since = Date.parse("2026-03-01T00:00:00Z");',
		'const format = sql.format("ADD COLUMN");',
		'const day = new Date("2026-03-01"); // hit',
		'const at = new Date(day + "T00:00:00Z"); // hit',
		'const label = dayjs(at).format("M월 D일"); // hit',
	]);
});

test("a role word and a class of another block in the selector of the file block are allowed", () => {
	assertHits(findRoleNameFaults, "src/filter.css", [
		".filter__comboBox { top: 0; }",
		".card__title--noWrap { top: 0; }",
		".card__infoBox { top: 0; } /* hit */",
	]);
	assertHits(findFileBlockFaults, "src/sidebar.css", [
		".sidebar__root { color: red; }",
		".layout__root--collapsed .sidebar__item { display: none; }",
		".chartCard__root { color: red; } /* hit */",
	]);
	assertHits(findFileBlockFaults, "app/docs/theme.css", [".sidebar__brand { color: red; }", ".toc__link { color: red; }"]);
});

test("a className function is checked, and an extra class after a modifier has no order", () => {
	assertHits(findClassNameFaults, "src/nav.tsx", [
		'const a = <NavLink className={(state) => (state.isActive ? "nav__link" : "nav__rest")} />; // hit',
		'const b = <NavLink className={({isActive}) => clsx("nav__link", isActive && "nav__link--on")} />;',
		'const c = <i className={clsx("a__list", "a__list--options", "a__readOnly")} />;',
		'const d = <i className={clsx(isOn && "a__list--on", "a__list")} />; // hit',
	]);
});

test("a style of a component or of a test harness can be something else than a declaration", () => {
	assertHits(findStyleFaults, "src/map.tsx", [
		"const a = <GeoJSON style={{color, weight}} />;",
		"const b = <rect style={{fill: color}} />; // hit",
	]);
	assertHits(findStyleFaults, "src/order.test.tsx", ["const a = <div style={{width: 320}} />;"]);
});

test("a long chain and a selector of a test are read without a crash or an assembly fault", () => {
	// biome-ignore lint/suspicious/noTemplateCurlyInString: 검사할 코드의 템플릿입니다.
	assertHits(findCssAssemblyFaults, "src/order.test.ts", ["expect(element).toHaveClass(`tooltip__root--${tone}`);"]);
	assertHits(findCssAssemblyFaults, "src/order.tsx", [
		'const a = <i className={"a__x--" + tone} />; // hit',
		'const b = <i className={"a__x " + extra} />;',
		`const c = <i className={extra + "a"${" + more".repeat(6000)}} />;`,
	]);
});

test("a group of elements, a theme of one file and a token of a theme selector are allowed", () => {
	assertHits(findGroupFaults, "src/order.css", [
		".a__x { &::before, &::after { top: 0; } }",
		".a__y { & :is(h1, h2) { top: 0; } }",
		'.a__z { &:is([data-state="open"], [aria-expanded="true"]) { top: 0; } } /* hit */',
	]);
	assertHits(findThemeFaults, "src/style/dark.css", [':root[data-theme="dark"] { --app-color-x: red; }']);
	assertHits(findThemeFaults, "src/order.css", [".a__x[data-theme-picker] { color: red; }"]);
	assertHits(findFallbackFaults, "src/order.css", ['[data-theme="light"] { --brand: red; }', ".a__x { color: var(--brand); }"]);
});

test("a breakpoint above a wrapped class block and an order inside a layer are reported", () => {
	assertHits(findPlaceFaults, "src/order.css", [
		"@media (width < 1024px) { .a__x { top: 0; } } /* hit */",
		"@supports (display: grid) { .a__y { top: 0; } }",
	]);
	assertHits(findWidthFaults, "src/order.css", [
		"@layer page {",
		"\t@media (width < 640px) { .a__x { top: 0; } }",
		"\t@media (width < 1024px) { .a__x { top: 0; } } /* hit */",
		"}",
		"@media not (width < 1024px) { .a__x { top: 0; } } /* hit */",
	]);
});

test("only the t of useTranslation is taken out of its object", () => {
	assertHits(findChainFaults, "src/page/loans/loan-list-section.tsx", [
		"const {t} = useTranslation();",
		'const {t} = useTranslation("loan");',
		"const {t, i18n} = useTranslation(); // hit",
		"const {t: translate} = useTranslation(); // hit",
		'const {t: tError} = useTranslation("error");',
		"const {t: tone} = useTranslation(); // hit",
		"const {i18n} = useTranslation(); // hit",
		"const {t} = useFormat(); // hit",
		"const {t} = translation; // hit",
		"const {t} = useTranslation() as Translation;",
		"const {t} = useTranslation.getFixed(); // hit",
		"const [{t}] = useTranslation(); // hit",
		"const {[t]: tKey} = useTranslation(); // hit",
	]);
});

test("an object type of four fields or more has a name, and a shorter one stays at the parameter", () => {
	assertHits(findParameterFaults, "src/page/orders/order-label.tsx", [
		"const format = (params: {paidAt: Date; now: Date}) => params;",
		"const label = (order: {id: string; price: number; currency: string}) => order;",
		"const summary = (order: {id: string; buyer: string; price: number; currency: string}) => order; // hit",
		"const optional = (order: {id: string; buyer?: string; price?: number; currency?: string}) => order; // hit",
		"const joined = (order: Order & {a: string; b: string; c: string; d: string}) => order; // hit",
		"const Card = (props: {id: string; buyer: string; price: number; currency: string}) => props;",
		"const named = (order: OrderSummary) => order;",
		"rows.map((row: {id: string; buyer: string; price: number; currency: string}) => row); // hit",
		"const save = (orders: readonly {id: string; buyer: string; price: number; currency: string}[]) => orders; // hit",
		"const client = {open: (order: {id: string; buyer: string; price: number; currency: string}) => order}; // hit",
		"const Panel = memo((props: {id: string; buyer: string; price: number; currency: string}) => props);",
		"export default memo(function (props: {id: string; buyer: string; price: number; currency: string}) { return null; });",
		"const renderRow = (row: {id: string; buyer: string; price: number; currency: string}) => <tr />;",
		"const listed = (rows: Array<{id: string; buyer: string; price: number; currency: string}>) => rows; // hit",
		"type Open = (session: {id: string; buyer: string; price: number; currency: string}) => void; // hit",
		"const keyed = (key: keyof {id: string; buyer: string; price: number; currency: string}) => key;",
		"const typed = (api: {read(id: string): void; read(id: number): void; get size(): number; set size(value: number); name: string}) => api;",
	]);
});

test("a value that is read once by the next statement is written in place", () => {
	assertHits(findLocalValueFaults, "src/page/loans/_function/build-titles.tsx", [
		"const readTitles = (loans: Loan[]) => {",
		"\tconst openLoans = loans.filter(isOpen); // hit",
		"\treturn openLoans.map(readTitle).toSorted();",
		"};",
		"const readRow = (id: string) => {",
		"\tconst row = findRow(id); // hit",
		"\treturn row;",
		"};",
		"const readMore = (loans: Loan[]) => {",
		"\tconst lateDays = loans.map(readDays);",
		"\treturn Math.max(0, ...lateDays);",
		"};",
		"const readTypedQuery = (id: string) => {",
		"\\tconst query = useQuery<Loan>(readOptions(id));",
		"\\treturn query;",
		"};",
		"const readNeither = (loan: Loan) => {",
		"\\tconst isNeither = !(loan.isPaid || loan.isVoid);",
		"\\treturn isNeither;",
		"};",
		"const readField = (form: Form) => {",
		"\\tconst field = createField(form);",
		"\\treturn field.render(<field.Label />);",
		"};",
		"const readBody = (id: string): Body => {",
		"\\tconst body = {id, extra: true};",
		"\\treturn body;",
		"};",
		"const readKeys = () => {",
		"\\tconst list = new Map;",
		"\\treturn list.keys();",
		"};",
		"const readKept = async (loans: Loan[]) => {",
		"\tconst saved = await save(loans);",
		"\treturn saved;",
		"};",
		"const readHooked = () => {",
		"\tconst query = useLoanQuery();",
		"\treturn query;",
		"};",
		"const readTwice = (loans: Loan[]) => {",
		"\tconst open = loans.filter(isOpen);",
		"\treturn open.map((loan) => open.indexOf(loan));",
		"};",
		"const readTyped = (loans: Loan[]) => {",
		"\tconst open: Loan[] = loans.filter(isOpen);",
		"\treturn open;",
		"};",
		"const readLater = (loans: Loan[]) => {",
		"\tconst open = loans.filter(isOpen);",
		"\tlog(loans);",
		"\treturn open;",
		"};",
		"const readInside = (loans: Loan[]) => {",
		"\tconst ids = new Set(loans.map(readId));",
		"\treturn loans.filter((loan) => ids.has(loan.id));",
		"};",
	]);
});

test("the setter of URL state takes a function when the next value reads the current one", () => {
	assertHits(findUpdaterFaults, "src/page/loans/loan-list-section.tsx", [
		"export const LoanListSection = () => {",
		"\tconst [urlParams, setUrlParams] = useQueryStates(loan_url_parsers);",
		'\tconst [page, setPage] = useQueryState("page", parseAsInteger);',
		"\tconst [searchParams, setSearchParams] = useSearchParams();",
		"\tsetUrlParams({page: urlParams.page + 1}); // hit",
		"\tsetPage(Math.max(1, page - 1)); // hit",
		'\tsetSearchParams({q: searchParams.get("q") ?? ""}); // hit',
		"\tsetUrlParams((current) => ({page: current.page + 1}));",
		"\tsetUrlParams({status, page: 1});",
		"\tsetPage(nextPage);",
		"\tsetPage(await fetchNextPage(page));",
		"};",
	]);
});

test("a Pick of written field names is an interface, and a Pick of a type parameter stays", () => {
	assertHits(findPickFaults, "src/type/user.ts", [
		'type UserPreview = Pick<UserRecord, "id" | "name">; // hit',
		'const readName = (user: Pick<UserRecord, "name">) => user.name; // hit',
		'type Preview<Row extends {id: string}> = Pick<Row, "id">;',
		"type Fields<Key extends keyof UserRecord> = Pick<UserRecord, Key>;",
		'type Rest = Omit<UserRecord, "id">;',
	]);
});

test("a constant of a module has a snake_case name", () => {
	assertHits(findConstantNameFaults, "src/constant/loan.ts", [
		"export const LOAN_STATUSES = statuses; // hit",
		"const LATE_FEE_PER_DAY = 100; // hit",
		'export const loanStatuses = ["all", "borrowed"] as const; // hit',
		"const maxPageSize = 100; // hit",
		"const emailPattern = /@/; // hit",
		"export const retryPolicy = {maxAttempts: 3} as const; // hit",
		"export const loan_statuses = statuses;",
		"export const maxDuration = 60;",
		"const queryClient = new QueryClient();",
		"const chartOptions = {animationDuration: 200};",
		"const buildRow = () => row;",
		"const isEnabled = true;",
		'export const Route = createFileRoute("/loans")({component: LoansPage});',
		"export const GET = async () => response;",
		"const readRow = () => {",
		"\tconst rowLimit = 5;",
		"};",
	]);
});

test("a function that builds a query key starts with a verb", () => {
	assertHits(findVerbFaults, "src/service/loan.ts", [
		'export const loanListQueryKey = () => ["loans"] as const; // hit',
		'export function memberQueryKey(id: string) { return ["members", id]; } // hit',
		'export const buildLoanListQueryKey = () => ["loans"] as const;',
		"export const getLoanQueryKey = (id: string) => [id];",
		"const invalidateLoanListQueryKey = () => client.invalidateQueries();",
		"const options = {queryKey: () => keys};",
	]);
});

test("a range that nests Math.min and Math.max is a clamp", () => {
	assertHits(findClampFaults, "src/page/loans/loan-list-section.tsx", [
		"const previous = Math.max(1, Math.min(page - 1, last_page)); // hit",
		"const next = Math.min(Math.max(page + 1, 1), last_page); // hit",
		"const fee = Math.min(days * day_fee, fee_limit);",
		"const longest = Math.max(first, Math.max(second, third));",
		"const low = Math.min(...values, Math.max(first, second));",
	]);
});

test("a value that fills a missing one is a declared name, unless it is empty", () => {
	assertHits(findFillFaults, "src/page/loans/_constant/url-parsers.ts", [
		'const status = parseAsStringLiteral(statuses).withDefault("all"); // hit',
		"const page = parseAsInteger.withOptions({shallow: false}).withDefault(1); // hit",
		'const email = settings.email ?? "help@example.com"; // hit',
		'const name = user.nickname || "-"; // hit',
		"const build = (size = 10) => size; // hit",
		"const count = counts.get(status) ?? 0;",
		"const first = text?.indexOf(mark) ?? -1;",
		"const step = (deepest ?? -1) + 1; // hit",
		'const text = lines[index] ?? "";',
		"const rows = response.rows ?? [];",
		"const isOpen = props.isOpen ?? false;",
		"const value = params.size ?? pagination_default_page_size;",
		"const parsed = parseAsInteger.withDefault(pagination_default_page);",
		'const schema = z.string().default("all");',
	]);
	assertHits(findFillFaults, "src/page/loans/_function/build-row.test.ts", ['const build = (title = "행") => title;']);
});

test("a callback of TanStack Query writes its parameters, and a callback of an unknown contract is left", () => {
	assertHits(findCallbackFaults, "src/service/loan.ts", [
		'const listQuery = {queryKey: ["loans"], queryFn: () => request("/loans")}; // hit',
		"useQuery({queryFn: () => request(path)}); // hit",
		"useMutation({",
		"\tmutationFn: () => postLogout(), // hit",
		"\tonSuccess: async () => {}, // hit",
		"\tonError: (_error, _variables) => {},",
		"});",
		"mutationLoanReturn.mutate(loan.id, {onSuccess: () => setOpen(false)}); // hit",
		"openModal({onSuccess: () => {}});",
		"const builder = {queryFn: () => ({data: 1})};",
		"useMutation({mutationFn: saveLoan, onSettled: invalidateLoans});",
	]);
});

test("a ternary or a wrong order inside a function like clsx is reported", () => {
	assertHits(findClassNameFaults, "src/page/orders-page.tsx", [
		'const a = <div className={cn("a__root", props.isOn ? "a__root--on" : "a__root--off")} />; // hit',
		'const b = <div className={classNames(props.className, "a__root")} />; // hit',
		'const c = <div className={cn("a__root", props.isOn && "a__root--on", props.className)} />;',
		"const d = <div className={cn(buttonVariants({size}), props.className)} />;",
	]);
});

test("a held route mounted under a prefix is reported", () => {
	assertHits(findContractFaults, "src/app.ts", [
		"const orderRoute = createOrderRoute(database);",
		'app.route("/orders", orderRoute); // hit',
		'app.route("/", orderRoute);',
		'app.route("/api/auth", authApp);',
	]);
});

test("a push onto a copy of an array is reported, and a string slice is not", () => {
	assertHits(findAssemblyFaults, "src/util/list.ts", [
		"const listColumns = (isAdmin: boolean) => {",
		"\tconst columns = base_columns.slice();",
		'\tif (isAdmin) columns.push("owner"); // hit',
		"\tconst tail = path.slice(1);",
		"\treturn [columns, tail];",
		"};",
	]);
});

test("the whole env object passed to a schema is a read outside config/env.ts", () => {
	assertHits(findEnvironmentFaults, "src/service/client.ts", [
		"const env = schema.parse(process.env); // hit",
		"const checked = envSchema.safeParse(import.meta.env); // hit",
		"const child = spawn(command, {env: {...process.env}});",
		"const body = schema.parse(response);",
	]);
});

test("a contract that a type or a call decides keeps its callbacks", () => {
	assertHits(findCallbackFaults, "src/page/loans/loan-options.ts", [
		"const cached: CachedListOptions = {queryKey, queryFn: () => readLoans()};",
		"const build = (): CachedListOptions => ({queryKey, queryFn: () => readLoans()});",
		"const list = defineResource({list: {queryKey, queryFn: () => readLoans()}});",
		"const checked = {queryKey, queryFn: () => readLoans()} satisfies CachedListOptions;",
		"const loose = {queryKey, queryFn: () => readLoans()}; // hit",
	]);
});

test("an overlap of two spans is not a clamp", () => {
	assertHits(findClampFaults, "src/page/loans/loan-span.ts", [
		"const start = Math.max(row.from, Math.min(selection.from, selection.to));",
		"const edge = Math.max(Math.min(a, b), Math.min(...ends));",
		"const page = Math.max(1, Math.min(next, lastPage)); // hit",
	]);
});

test("a key function that returns no array keeps its verb", () => {
	assertHits(findVerbFaults, "src/page/loans/loan-query-key.ts", [
		"export const hashQueryKey = (key: QueryKey) => JSON.stringify(key);",
		'export const loanQueryKey = () => ["loans"] as const; // hit',
	]);
});

test("a schema of system keys may parse process.env", () => {
	assertHits(findEnvironmentFaults, "script/ci.ts", [
		"const schema = z.object({CI: z.string(), GITHUB_SHA: z.string()});",
		"const ci = schema.parse(process.env);",
		"const app = z.object({API_URL: z.string()}).parse(process.env); // hit",
	]);
});

test("a route name of another scope is not a held route", () => {
	assertHits(findContractFaults, "src/app.ts", [
		"const build = () => {",
		"\tconst route = createOrderRoute(db);",
		'\treturn app.route("/orders", route); // hit',
		"};",
		'const mount = (route: Hono) => app.route("/api/auth", route);',
	]);
});

test("a Suspense fallback written as text is reported, and a loading component stays", () => {
	assertHits(findFallbackTextFaults, "src/page/orders/orders-page.tsx", [
		"const a = <Suspense fallback={<p>불러오는 중입니다.</p>}><List /></Suspense>; // hit",
		'const b = <React.Suspense fallback="Loading"><List /></React.Suspense>; // hit',
		'const c = <Suspense fallback={<p>{t("loading")}</p>}><List /></Suspense>; // hit',
		"const d = <Suspense fallback={<Spinner />}><List /></Suspense>;",
		'const e = <Suspense fallback={<div className="skeleton" />}><List /></Suspense>;',
		'const f = <Suspense fallback={<div><span className="sr-only">Loading</span><i /></div>}><List /></Suspense>;',
		'const g = <ErrorBoundary fallback="error"><List /></ErrorBoundary>;',
		"const h = <Suspense fallback={null}><List /></Suspense>;",
	]);
});

test("a route test reads the response body with the schema before it compares", () => {
	assertHits(findBodyFaults, "src/module/loan/loan.route.integration.test.ts", [
		'test("reads", async () => {',
		"\tconst order = (await response.json()) as Order; // hit",
		"\texpect(order.id).toBe(1);",
		"\tconst {secret} = (await response.json()) as {secret: string};",
		"\tconst invite = (await response.json()) as Invite;",
		"\tawait join(invite.secret);",
		"});",
		"const readAll = async () => (await response.json()) as Loan[];",
		'expect(await response.json()).toStrictEqual({code: "no_loan"}); // hit',
		"await expect(response.json()).resolves.toEqual({}); // hit",
		"const body: unknown = await response.json();",
		"const raw = (await response.json()) as unknown;",
		"expect(loanSchema.parse(await response.json())).toBeDefined();",
		"expect(body).toStrictEqual({});",
	]);
});

test("a fallback tag that holds a value or nothing is not text", () => {
	assertHits(findFallbackTextFaults, "src/page/orders/orders-page.tsx", [
		"const a = <Suspense fallback={<div>{rows}</div>}><List /></Suspense>;",
		"const b = <Suspense fallback={<ul>{list.map(renderRow)}</ul>}><List /></Suspense>;",
		'const c = <Suspense fallback={<div className="skeleton">&nbsp;</div>}><List /></Suspense>;',
		'const d = <Suspense fallback={<div>{" "}</div>}><List /></Suspense>;',
		'const e = <Suspense fallback={t("loading")}><List /></Suspense>; // hit',
	]);
});

test("a request body and a specification comparison are not response assertions", () => {
	assertHits(findBodyFaults, "src/module/order/order.route.test.ts", [
		'expect(await request.json()).toStrictEqual({to: "kim"});',
		"expect(await response.json()).toStrictEqual(committedSpec);",
		'expect(await spec.json()).toMatchObject({openapi: "3.1.0"});',
		'test("reads", async () => {',
		"\tconst order = (await created.json()) as Order;",
		'\texpect(sentMail.order).toBe("1");',
		"\texpect((await app.request(order.url)).status).toBe(200);",
		'\texpect(((await other.json()) as Order).id).toBe("2"); // hit',
		"});",
	]);
});

test("a cap on the larger of two values is not a clamp", () => {
	assertHits(findClampFaults, "src/page/loans/loan-height.ts", [
		"const height = Math.min(600, Math.max(left.height, right.height));",
		"const page = Math.min(last_page, Math.max(current, 1)); // hit",
		"const safe = Math.max(1, Math.min(current, last)); // hit",
	]);
});

test("a case title that is not a sentence is reported, and a sentence with a label is not", () => {
	assertHits(findTitleFaults, "src/order.test.ts", [
		'test("빈 목록", () => {}); // hit',
		'test("빈 목록이면 0원이다", () => {}); // hit',
		'test("빈 목록이면 0원을 반환합니다", () => {});',
		'test("빈 목록이면 0원을 반환합니다: 관리자", () => {});',
		'test("opens 주문 상세 내역", () => {});',
		'describe("주문이 없을 때", () => {});',
		'test.each([{name: "빈 목록"}])("$name", () => {}); // hit',
		'test.each([{name: "빈 목록이면 0원입니다"}])("$name", () => {});',
		'test.each([{total: 0}])("빈 목록: $total", () => {}); // hit',
	]);
});

test("a function that is called once is reported only where its body can move to the call", () => {
	assertHits(findSingleUseFaults, "src/order.ts", [
		"export const buildView = (rows: number[]) => {",
		"\tconst countRows = () => rows.length; // hit",
		"\tconst count = countRows();",
		"\treturn {count};",
		"};",
		"export const saveView = async () => {",
		"\tconst readClock = () => Date.now();",
		"\tawait save();",
		"\tconst finishedAt = readClock();",
		"\treturn finishedAt;",
		"};",
		"export const runAction = async () => {",
		"\tconst loadRows = async () => {",
		'\t\t"use server";',
		"\t\treturn readRows();",
		"\t};",
		"\treturn await loadRows();",
		"};",
		"export const watchOrders = (socket: Socket, views: View[]) => {",
		'\tsocket.on("change", (event) => {',
		"\t\tevent.orders.forEach((order) => {",
		"\t\t\tviews.forEach((view) => {",
		"\t\t\t\tconst saveLines = () => {",
		"\t\t\t\t\torder.lines.forEach((line) => {",
		"\t\t\t\t\t\tif (line.amount > 0) view.save(line);",
		"\t\t\t\t\t});",
		"\t\t\t\t};",
		"\t\t\t\tsaveLines();",
		"\t\t\t});",
		"\t\t});",
		"\t});",
		"};",
	]);
});
