import type {Node} from "oxc-parser";

import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {listEventProps} from "./event.ts";
import {isFunctionNode, listChoices, listNodes, listReturns, readCalleeName, unwrapExpression} from "./node.ts";
import type {FunctionLike} from "./node.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 커링의 기준
//
// passed_name  인라인 화살표에서 부르는 핸들러와 콜백 프롭의 이름입니다.
// with_name    팩토리 이름에 인자를 `With`로 붙인 이름입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const passed_name = /^(?:handle|on)[A-Z]/;
const with_name = /^handle\w*?With([A-Z]\w*)$/;
const wrapped = "인라인 화살표 대신 커링 팩토리를 넘깁니다. 예: onClick={handleItemClick(item.id)}";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름을 붙인 함수
//
// name  함수를 선언한 이름입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Named {
	name: string;
	start: number;
	func: FunctionLike;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 호출부의 값을 넘기는 화살표의 판정
//
// @desc        본문이 핸들러 호출 하나이고, 화살표의 매개변수가 아닌 값을 넘기는 함수인지 확인합니다.
// @constraint  매개변수만 넘기는 화살표는 핸들러를 그대로 넘길 자리이므로 해당하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isWrapper = (func: FunctionLike): boolean => {
	const [statement, second] = func.body?.type === "BlockStatement" ? func.body.body : [];
	const only = statement?.type === "ExpressionStatement" && second === undefined ? statement.expression : undefined;
	const body = (func.body?.type === "BlockStatement" ? only : func.body) as Node | undefined;
	const inner = body?.type === "UnaryExpression" && body.operator === "void" ? body.argument : body;
	if (inner === undefined) return false;

	const call = unwrapExpression(inner);
	if (call.type !== "CallExpression" || !passed_name.test(readCalleeName(call) ?? "")) return false;

	const params = new Set(
		func.params.flatMap((param) => listNodes(param).flatMap((node) => (node.type === "Identifier" ? [node.name] : []))),
	);

	return call.arguments.some((argument) => {
		const value = unwrapExpression(argument as Node);
		const root = value.type === "MemberExpression" ? value.object : value;

		return (
			!(root.type === "Identifier" && params.has(root.name)) &&
			!listNodes(value).some((node) => node.type === "Identifier" && params.has(node.name))
		);
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 팩토리 하나의 판정
//
// @desc  이름에 `With<인자>`를 붙였거나, 안쪽 함수에 이름을 붙여 반환하는 팩토리의 문구를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readFactoryFault = ({name, func}: Named, named: Named[]): string | undefined => {
	if (!name.startsWith("handle")) return undefined;

	const returned = listReturns(func).map(unwrapExpression);
	const inner = named.filter((item) => func.start < item.func.start && item.func.end <= func.end);
	const isNamedReturn = returned.some((node) => node.type === "Identifier" && inner.some((item) => item.name === node.name));
	if (isNamedReturn) return "안쪽 함수에 이름을 붙이지 않고 화살표를 바로 반환합니다. 예: const handleItemClick = (id) => (_event) => {…}";

	const suffix = with_name.exec(name)?.[1]?.toLowerCase();
	const isArgumentSuffix =
		suffix !== undefined &&
		returned.some(isFunctionNode) &&
		func.params.some((param) => param.type === "Identifier" && suffix.includes(param.name.toLowerCase()));

	return isArgumentSuffix ? `\`${name}\`: 팩토리 이름에 With<인자>를 붙이지 않습니다. 예: handleListItemClick(productId)` : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 핸들러 커링의 검사
//
// @desc  호출부의 값을 넘기는 인라인 화살표, 팩토리의 형식, 값 없이 커링한 호출, JSX에 넘긴 Effect Event를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const named = listNodes(file.program).flatMap((node): Named[] => {
		if (node.type === "FunctionDeclaration" && node.id !== null) return [{name: node.id.name, start: node.id.start, func: node}];
		if (node.type !== "VariableDeclarator" || node.id.type !== "Identifier" || !isFunctionNode(node.init as Node | null)) return [];

		return [{name: node.id.name, start: node.id.start, func: node.init as FunctionLike}];
	});

	const effectEvents = new Set(
		listNodes(file.program).flatMap((node) => {
			if (node.type !== "VariableDeclarator" || node.id.type !== "Identifier" || node.init === null) return [];

			return readCalleeName(node.init) === "useEffectEvent" ? [node.id.name] : [];
		}),
	);
	const inProps = listEventProps(file.program).flatMap((prop) =>
		listChoices(prop.value).flatMap((choice): Fault[] => {
			if (isFunctionNode(choice)) return isWrapper(choice) ? [{start: choice.start, message: wrapped}] : [];
			if (choice.type === "Identifier" && effectEvents.has(choice.name)) {
				const message = `\`${choice.name}\`: useEffectEvent 함수는 JSX에 넘기지 않습니다. 이벤트에는 handle… 핸들러를 따로 선언합니다`;

				return [{start: choice.start, message}];
			}
			if (choice.type !== "CallExpression" || choice.arguments.length > 0 || choice.callee.type !== "Identifier") return [];

			const name = choice.callee.name;
			const factory = named.find((item) => item.name === name && name.startsWith("handle"));
			if (factory === undefined || factory.func.params.length > 0 || !listReturns(factory.func).some(isFunctionNode)) return [];

			return [
				{
					start: choice.start,
					message: `호출부의 값이 없으면 커링하지 않고 핸들러를 넘깁니다. 예: on${prop.event}={handleRow${prop.event}}`,
				},
			];
		}),
	);
	const inFactories = named.flatMap((item): Fault[] => {
		const message = readFactoryFault(item, named);

		return message === undefined ? [] : [{start: item.start, message}];
	});

	return [...inProps, ...inFactories];
};
