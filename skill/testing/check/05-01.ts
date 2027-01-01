import type {CallExpression, Node, Program} from "oxc-parser";

import {listImports, readMethod, readName, readText} from "../../check-kit/match.ts";
import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {visitNodes} from "../../check-kit/tree.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// locator 검사의 상수
//
// browser_spec     Playwright의 테스트로 보는 파일의 경로입니다.
// other_runner     Playwright가 아닌 러너입니다. 이 러너를 가져온 파일은 확인하지 않습니다.
// input_method     요소를 누르거나 값을 넣는 메서드입니다. 단언과 측정의 locator는 모양을 확인하는 것일 수 있어 제외합니다.
// order_method     순서로 고른 요소를 확인하는 메서드입니다. CSS 클래스는 모양을 확인하는 hover를 제외합니다.
// measure_method   렌더 위치와 모양을 재는 메서드입니다. 재는 대상의 CSS 클래스는 원문이 허용합니다.
// selector_method  첫 인자가 선택자인 메서드입니다.
// narrow_method    같은 요소를 좁히는 메서드입니다. 행인지는 그 앞의 locator로 판단합니다.
// row_role         순서가 계약일 수 있는 행과 셀의 role입니다.
// row_selector     행과 셀을 고르는 선택자입니다.
// row_word         이름의 낱말 중 행, 셀, 열입니다.
// class_selector   CSS 클래스로 고르는 선택자입니다.
// order_selector   순서로 고르는 선택자입니다.
//
// @constraint  `nth(index)`처럼 변수로 고른 것은 같은 요소를 모두 확인하는 반복이므로 제외합니다.
// @constraint  `focus`는 키보드 이동을 시험하며 마지막 요소에 일부러 두므로 확인하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const browser_spec = /\.(?:e2e|integration)\.(?:spec|test)\.tsx?$|\.spec\.tsx?$|(?:^|\/)e2e\//;
const other_runner = /^(?:vitest|@testing-library\/|node:test|bun:test)/;
const input_method =
	/^(?:click|dblclick|fill|clear|press|pressSequentially|check|uncheck|setChecked|selectOption|setInputFiles|tap|dragTo)$/;
const order_method = /^hover$/;
const measure_method = /^(?:evaluate|evaluateAll|boundingBox|screenshot)$/;
const selector_method = /^(?:locator|frameLocator|click|dblclick|fill|press|check|uncheck|tap)$/;
const narrow_method = /^(?:filter|and|or|describe|first)$/;
const row_role = /^(?:row|cell|gridcell|columnheader|rowheader|listitem)$/;
const row_selector = /(?:^|[\s>+~(])(?:tr|td|th|li)(?![\w-])|role=["']?(?:row|cell|gridcell|listitem)/;
const row_word = /^(?:row|cell|column)s?$/i;
const class_selector = /(?:^|[\s>+~,(]|[a-zA-Z0-9\])*])\.-?[a-zA-Z_][\w-]*|\[class[*^$~|]?=/;
const order_selector = /:(?:nth-child|nth-of-type|nth-last-child|first-child|last-child|last-of-type)\b|>>\s*nth=/;
const scope_node =
	/^(?:Program|BlockStatement|ForStatement|ForOfStatement|ForInStatement|ArrowFunctionExpression|FunctionDeclaration|FunctionExpression)$/;
const messages = {
	order:
		'조작할 요소를 last, nth로 고르지 않고 소유 구역과 이름으로 좁힙니다. 예: page.getByRole("dialog", {name}).getByRole("button", {name})',
	className: 'CSS 클래스로 고르지 않고 role, 이름, label로 찾습니다. 없으면 test id를 씁니다. 예: getByRole("button", {name: "저장"})',
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선언한 변수
//
// from  이름이 보이는 범위의 시작입니다.
// to    이름이 보이는 범위의 끝입니다.
// init  변수의 값입니다. 함수의 인자와 반복의 변수처럼 값을 알 수 없으면 null입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Declared {
	name: string;
	from: number;
	to: number;
	init: Node | null;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 변수의 값 조회
//
// @desc  위치에서 보이는 선언 중 가장 안쪽의 값을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
type FindInit = (name: string, position: number) => Node | null;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 변수의 선언 수집
//
// @desc     파일의 변수와 함수 인자를 보이는 범위와 함께 모아, 값을 조회하는 함수를 반환합니다.
// @caution  같은 이름을 다른 테스트에서 다시 선언하므로, 이름만으로 찾지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const collectDeclared = (program: Program): FindInit => {
	const scopes: {start: number; end: number}[] = [];
	const variables: {name: string; start: number; init: Node | null}[] = [];
	const parameters: Declared[] = [];

	visitNodes<Node>(program, (node) => {
		if (scope_node.test(node.type)) scopes.push(node);
		if (node.type === "VariableDeclarator") variables.push({name: readName(node.id), start: node.start, init: node.init});
		if (node.type !== "ArrowFunctionExpression" && node.type !== "FunctionDeclaration" && node.type !== "FunctionExpression") return;

		for (const parameter of node.params) {
			if (parameter.type === "Identifier") parameters.push({name: parameter.name, from: node.start, to: node.end, init: null});
		}
	});

	const declared = variables.map(({name, start, init}) => {
		const inside = scopes.filter((scope) => scope.start <= start && start < scope.end);
		const scope = inside.toSorted((left, right) => left.end - left.start - (right.end - right.start))[0] ?? program;

		return {name, from: scope.start, to: scope.end, init};
	});
	const all = [...parameters, ...declared];

	return (name, position) => {
		const seen = all.filter((entry) => entry.name === name && entry.from <= position && position < entry.to);

		return seen.toSorted((left, right) => left.to - left.from - (right.to - right.from))[0]?.init ?? null;
	};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// locator를 이어 부른 호출의 조회
//
// @desc  바깥부터 안쪽까지의 호출을 반환하며, 변수에서 시작하면 그 변수의 값에 있는 호출을 이어 붙입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listCalls = (node: Node, findInit: FindInit, seen: Set<Node> = new Set()): CallExpression[] => {
	if (seen.has(node)) return [];

	seen.add(node);

	if (node.type === "AwaitExpression") return listCalls(node.argument, findInit, seen);
	if (node.type === "MemberExpression") return listCalls(node.object, findInit, seen);
	if (node.type === "CallExpression") {
		const inner = node.callee.type === "MemberExpression" ? listCalls(node.callee.object, findInit, seen) : [];

		return [node, ...inner];
	}

	const init = node.type === "Identifier" ? findInit(node.name, node.start) : null;

	return init === null ? [] : listCalls(init, findInit, seen);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 행, 셀, 열의 이름 판정
//
// @desc     이름이나 test id를 낱말로 나눠, 행, 셀, 열의 낱말이 있는 경우, 참을 반환합니다.
// @example  ("findRows") → true
// @example  ("arrowButtons") → false
// -----------------------------------------------------------------------------------------------------------------------------------------
const hasRowWord = (name: string): boolean => name.split(/(?=[A-Z])|[^A-Za-z]+/).some((word) => row_word.test(word));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 행과 셀을 고른 locator의 판정
//
// @desc        순서를 건 locator가 행, 셀, 목록의 항목인 경우, 참을 반환합니다.
// @constraint  행 안의 버튼처럼 행에서 다시 고른 요소는 행이 아닙니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isRowLocator = (node: Node, findInit: FindInit, seen: Set<Node> = new Set()): boolean => {
	if (seen.has(node)) return false;

	seen.add(node);

	if (node.type === "AwaitExpression") return isRowLocator(node.argument, findInit, seen);
	if (node.type === "MemberExpression") return !node.computed && hasRowWord(node.property.name);
	if (node.type === "Identifier") {
		const init = findInit(node.name, node.start);

		return hasRowWord(node.name) || (init !== null && isRowLocator(init, findInit, seen));
	}
	if (node.type !== "CallExpression") return false;

	const method = readMethod(node);
	if (node.callee.type === "MemberExpression" && narrow_method.test(method)) return isRowLocator(node.callee.object, findInit, seen);

	const [first] = node.arguments;
	const text = first?.type === "SpreadElement" ? "" : (readText(first) ?? "");

	if (method === "getByRole") return row_role.test(text);
	if (method === "locator") return row_selector.test(text) || hasRowWord(text);
	if (method === "getByTestId") return hasRowWord(text);

	return hasRowWord(method || readName(node.callee));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선택자 인자의 조회
//
// @desc  `locator(…)`나 `page.click(…)`처럼 첫 인자가 선택자인 호출인 경우, 그 글을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readSelector = (call: CallExpression): string | undefined => {
	const method = readMethod(call);
	const isPage = call.callee.type === "MemberExpression" && readName(call.callee.object) === "page";
	const [first] = call.arguments;

	if (!selector_method.test(method) || (input_method.test(method) && !isPage)) return undefined;

	return first?.type === "SpreadElement" ? undefined : readText(first);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 호출 하나의 결함 조회
//
// @desc  순서로 고른 호출과, 누르거나 값을 넣는 대상의 CSS 클래스 선택자를 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findCallFaults = (call: CallExpression, findInit: FindInit, isInput: boolean): Fault[] => {
	const start = call.callee.type === "MemberExpression" ? call.callee.property.start : call.start;
	const method = readMethod(call);
	if (method === "last" || method === "nth") {
		const [position] = call.arguments;
		const isFixed = method === "last" || position?.type !== "Identifier";
		const isRow = call.callee.type === "MemberExpression" && isRowLocator(call.callee.object, findInit);

		return isFixed && !isRow ? [{start, message: messages.order}] : [];
	}

	const selector = readSelector(call);
	if (selector === undefined || /^(?:text|xpath|role|data-testid)=|^\/\//.test(selector)) return [];
	if (isInput && class_selector.test(selector.replace(/"[^"]*"|'[^']*'/g, '""'))) return [{start, message: messages.className}];

	return order_selector.test(selector) && !row_selector.test(selector) ? [{start, message: messages.order}] : [];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 재는 대상의 조회
//
// @desc  `evaluate`나 `boundingBox`로 재는 locator를 만든 호출의 결함 위치를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listMeasured = (program: Program, findInit: FindInit): Set<number> => {
	const starts = new Set<number>();
	visitNodes<Node>(program, (node) => {
		if (node.type !== "CallExpression" || node.callee.type !== "MemberExpression") return;
		if (!measure_method.test(readMethod(node))) return;

		for (const call of listCalls(node.callee.object, findInit)) {
			for (const fault of findCallFaults(call, findInit, true)) {
				if (fault.message === messages.className) starts.add(fault.start);
			}
		}
	});

	return starts;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// Playwright 파일의 판정
//
// @desc  `@playwright/test`를 가져오거나 브라우저 테스트의 경로인 파일인 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isPlaywright = (path: string, program: Program): boolean => {
	const sources = listImports(program).map(({source}) => source);
	if (sources.some((source) => other_runner.test(source))) return false;

	return browser_spec.test(path) || sources.some((source) => source === "@playwright/test" || source === "playwright");
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// locator의 검사
//
// @desc  순서나 CSS 클래스로 고른 조작 대상을 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = ({path, program}) => {
	if (program === undefined || !isPlaywright(path, program)) return [];

	const findInit = collectDeclared(program);
	const faults = new Map<number, Fault>();

	visitNodes<Node>(program, (node) => {
		if (node.type !== "CallExpression" || node.callee.type !== "MemberExpression") return;

		const method = readMethod(node);
		const isInput = input_method.test(method);
		if (!isInput && !order_method.test(method)) return;

		const isPage = readName(node.callee.object) === "page";

		for (const call of listCalls(isPage ? node : node.callee.object, findInit)) {
			for (const fault of findCallFaults(call, findInit, isInput)) faults.set(fault.start, fault);
		}
	});

	const measured = listMeasured(program, findInit);

	return [...faults.values()].filter(({start}) => !measured.has(start));
};
