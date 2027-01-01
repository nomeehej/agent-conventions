import type {Node, Program} from "oxc-parser";

import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {listEventProps} from "./event.ts";
import {isFunctionNode, listChoices, listNodes, listReturns, readCalleeName, unwrapExpression} from "./node.ts";
import {isReactFile} from "./source.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 핸들러 이름의 기준
//
// on_name        프롭의 이름입니다. 선언에는 쓰지 않습니다.
// handle_name    핸들러의 이름입니다.
// bare_events    `handle` 바로 뒤에 붙으면 대상이 없는 DOM 이벤트입니다. 소문자로 비교합니다.
// handler_maker  결과가 핸들러인 호출입니다. react-hook-form의 `handleSubmit`이 해당하며, `useEffectEvent`는 아닙니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const on_name = /^on(?=[A-Z])/;
const handle_name = /^handle(?=[A-Z]|$)/;
const bare_events = [
	"Click",
	"DoubleClick",
	"ContextMenu",
	"Change",
	"Input",
	"Submit",
	"KeyDown",
	"KeyUp",
	"KeyPress",
	"Focus",
	"Blur",
	"Scroll",
	"Wheel",
	"Resize",
	"MouseDown",
	"MouseUp",
	"MouseMove",
	"MouseEnter",
	"MouseLeave",
	"PointerDown",
	"PointerUp",
	"PointerMove",
	"PointerEnter",
	"PointerLeave",
	"DragStart",
	"DragEnd",
	"DragOver",
	"Drop",
	"Paste",
	"TouchStart",
	"TouchMove",
	"TouchEnd",
	"DragEnter",
	"DragLeave",
	"TransitionEnd",
	"AnimationStart",
	"AnimationEnd",
	"CompositionStart",
	"CompositionEnd",
];
const handler_maker = /^(?:useCallback|handleSubmit)$/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름을 붙인 함수의 선언
//
// scope      이 이름을 쓸 수 있는 함수나 파일입니다.
// isHandler  함수를 선언했거나 `EventHandler` 타입을 붙인 선언인지 나타냅니다.
// isFactory  호출 결과가 항상 함수인 커링 팩토리인지 나타냅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Declared {
	name: string;
	start: number;
	scope: Node;
	isHandler: boolean;
	isFactory: boolean;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름의 선언 목록
//
// @desc  파일의 함수와 변수 선언을 이름, 쓸 수 있는 범위와 함께 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listDeclared = (program: Program, nodes: Node[]): Declared[] => {
	const functions = nodes.filter(isFunctionNode);
	const findScope = (node: Node): Node => functions.findLast((item) => item.start < node.start && node.end <= item.end) ?? program;

	return nodes.flatMap((node) => {
		if (node.type === "FunctionDeclaration" && node.id !== null) {
			return [{name: node.id.name, start: node.id.start, scope: findScope(node), isHandler: true, isFactory: false}];
		}
		if (node.type !== "VariableDeclarator" || node.id.type !== "Identifier" || node.init === null) return [];

		const value = unwrapExpression(node.init);
		const annotation = (node.id as {typeAnnotation?: {typeAnnotation: Node} | null}).typeAnnotation?.typeAnnotation;
		const typeName = annotation?.type === "TSTypeReference" && annotation.typeName.type === "Identifier" ? annotation.typeName.name : "";
		const isHandler = isFunctionNode(value) || typeName.endsWith("EventHandler") || handler_maker.test(readCalleeName(value) ?? "");

		const returned = isFunctionNode(value) ? listReturns(value) : [];
		const isFactory = returned.length > 0 && returned.every((item) => isFunctionNode(unwrapExpression(item)));

		return [{name: node.id.name, start: node.id.start, scope: findScope(node), isHandler, isFactory}];
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 핸들러를 전달한 곳
//
// name     전달한 이름입니다.
// event    프롭 이름에서 `on`을 뺀 이름이나 `addEventListener`의 이벤트 이름입니다.
// start    전달한 위치입니다.
// isCall   이름을 호출한 결과를 전달했는지 나타냅니다.
// isHeard  `addEventListener`에 전달했는지 나타냅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Connection {
	name: string;
	event: string;
	start: number;
	isCall: boolean;
	isHeard: boolean;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 핸들러를 전달한 곳의 목록
//
// @desc  `on*` 프롭과 `addEventListener`에 이름으로 전달한 곳을 반환하며, 팩토리를 호출한 경우 팩토리의 이름을 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listConnections = (program: Program, nodes: Node[]): Connection[] => {
	const fromProps = listEventProps(program).flatMap((prop) =>
		listChoices(prop.value).flatMap((choice) => {
			if (choice.type === "Identifier") return [{name: choice.name, event: prop.event, start: choice.start, isCall: false, isHeard: false}];
			if (choice.type !== "CallExpression") return [];

			const {callee} = choice;

			return callee.type === "Identifier"
				? [{name: callee.name, event: prop.event, start: callee.start, isCall: true, isHeard: false}]
				: [];
		}),
	);
	const fromListeners = nodes.flatMap((node) => {
		if (node.type !== "CallExpression" || readCalleeName(node) !== "addEventListener") return [];

		const [type, listener] = node.arguments;
		if (type?.type !== "Literal" || typeof type.value !== "string" || listener?.type !== "Identifier") return [];

		return [{name: listener.name, event: type.value, start: listener.start, isCall: false, isHeard: true}];
	});

	return [...fromProps, ...fromListeners];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름 끝에 붙일 이벤트
//
// @desc        DOM 이벤트와 `addEventListener`의 이벤트는 전체를, 그 밖의 프롭은 마지막 낱말을 반환합니다.
// @constraint  프롭 이름의 앞 낱말은 대상일 수 있으므로, 이름에 반복하지 않아도 됩니다.
// @example     ("ActionClick") → "Click"
// @example     ("keydown") → "KeyDown"
// -----------------------------------------------------------------------------------------------------------------------------------------
const readEventWord = (event: string): string => {
	const known = bare_events.find((item) => item.toLowerCase() === event.toLowerCase());
	const word = known ?? /[A-Z][a-z0-9]*$/.exec(event)?.[0] ?? event;

	return `${word.charAt(0).toUpperCase()}${word.slice(1)}`;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 핸들러 이름 하나의 판정
//
// @desc        선언한 이름과 전달한 이벤트를 비교하여, 이름을 고쳐야 하는 경우 문구를 반환합니다.
// @constraint  서로 다른 이벤트 여러 개에 전달한 핸들러는 붙일 이벤트를 정할 수 없으므로, 이벤트 이름을 확인하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readFault = (declared: Declared, connections: Connection[]): string | undefined => {
	const {name, isHandler} = declared;
	const events = connections.map((connection) => connection.event);
	const heard = connections.filter((connection) => connection.isHeard).map((connection) => connection.event);
	const word = readEventWord(events[0] ?? "Click");
	const full = `${(events[0] ?? "Click").charAt(0).toUpperCase()}${(events[0] ?? "Click").slice(1)}`;
	const example = heard.length > 0 ? "handleWindowResize" : `handleRow${full}`;
	const wrong = `\`${name}\` 대신 handle + 대상 + 이벤트로 짓습니다`;

	if (on_name.test(name) && (isHandler || events.length > 0)) return `${wrong}. \`on*\`은 프롭 이름에만 씁니다. 예: ${example}`;
	if (!isHandler) return undefined;
	if (!handle_name.test(name)) return events.length === 0 ? undefined : `${wrong}. 예: ${example}`;

	const rest = name.replace(handle_name, "");
	if (rest === "") return `\`${name}\`에 대상과 이벤트를 넣습니다. 예: ${example}`;

	const single = events.filter((event) => /^[A-Z][a-z]+$/.test(event));
	if ([...bare_events, ...single, ...heard].some((event) => event.toLowerCase() === rest.toLowerCase())) {
		return `\`${name}\`에 대상을 넣습니다. 예: handleRow${rest}`;
	}

	const words = new Set(events.map(readEventWord));
	if (words.size !== 1 || !/^[A-Za-z]+$/.test(word)) return undefined;
	if (heard.length > 0) {
		const isKept = name.toLowerCase().includes(word.toLowerCase());

		return isKept ? undefined : `\`${name}\`에 대상과 이벤트 이름을 넣습니다. 예: handleWindowResize`;
	}
	if (name.toLowerCase().endsWith(word.toLowerCase())) return undefined;

	const stem = name.replace(/\d+$/, "");
	const renamed = stem.toLowerCase().endsWith(word.toLowerCase()) ? stem : `${stem}${full}`;

	return `\`${name}\` 끝에 이벤트 이름을 붙입니다. 예: ${renamed}`;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 핸들러 이름의 검사
//
// @desc  React 코드에서 `handle` + 대상 + 이벤트가 아닌 핸들러 이름을 선언의 위치로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const {program} = file;
	if (program === undefined || !isReactFile(file)) return [];

	const nodes = listNodes(program);
	const declared = listDeclared(program, nodes);
	const connections = listConnections(program, nodes);
	const resolve = ({name, start}: Connection) =>
		declared
			.filter((item) => item.name === name && item.scope.start <= start && start <= item.scope.end)
			.toSorted((left, right) => right.scope.start - left.scope.start)[0];
	const resolved = connections.flatMap((connection) => {
		const declaration = resolve(connection);

		return declaration === undefined || (connection.isCall && !declaration.isFactory) ? [] : [{declaration, connection}];
	});

	return declared.flatMap((item): Fault[] => {
		const own = resolved.filter((entry) => entry.declaration === item).map((entry) => entry.connection);
		const message = readFault(item, own);

		return message === undefined ? [] : [{start: item.start, message}];
	});
};
