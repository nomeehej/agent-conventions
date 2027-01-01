import type {Node} from "oxc-parser";

import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {isFunctionNode, listNodes, readCalleeName, unwrapExpression} from "./node.ts";
import type {FunctionLike} from "./node.ts";
import {isReactFile, isTestFile} from "./source.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 커스텀 훅의 기준
//
// hook_name  훅의 이름입니다. React의 `use`도 훅 호출입니다.
// hook_file  훅을 두는 폴더의 `use-…` 파일입니다. React를 가져오지 않아도 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const hook_name = /^use(?=[A-Z]|$)/;
const hook_file = /(?:^|\/)_?hooks?\/use-[^/]+$/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일 최상위 함수의 목록
//
// @desc  파일 최상위에 선언한 함수를 이름, 위치와 함께 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listTopFunctions = (body: Node[]): {name: string; start: number; func: FunctionLike}[] =>
	body.flatMap((statement) => {
		const declaration =
			statement.type === "ExportNamedDeclaration" || statement.type === "ExportDefaultDeclaration" ? statement.declaration : statement;
		const node = declaration as Node | null;
		if (node?.type === "FunctionDeclaration" && node.id !== null) return [{name: node.id.name, start: node.id.start, func: node}];
		if (node?.type !== "VariableDeclaration") return [];

		return node.declarations.flatMap((declarator) => {
			const value = declarator.init === null ? undefined : unwrapExpression(declarator.init as Node);
			if (declarator.id.type !== "Identifier" || value === undefined || !isFunctionNode(value)) return [];

			return [{name: declarator.id.name, start: declarator.id.start, func: value}];
		});
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 계산만 하는 훅의 검사
//
// @desc        훅을 하나도 부르지 않는 `use…` 함수를 반환합니다.
// @constraint  `async` 함수는 훅이 될 수 없으므로 동사 `use`로 시작하는 함수로 처리합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	if (isTestFile(file.path) || !(hook_file.test(file.path) || isReactFile(file))) return [];

	return listTopFunctions((file.program?.body ?? []) as Node[]).flatMap(({name, start, func}): Fault[] => {
		if (!hook_name.test(name) || func.async) return [];
		if (listNodes(func.body).some((node) => hook_name.test(readCalleeName(node) ?? ""))) return [];

		return [
			{
				start,
				message: `\`${name}\`: 훅을 부르지 않으면 훅이 아닙니다. 컴포넌트 안에서 계산하거나 calculate…, build… 함수로 _function에 둡니다`,
			},
		];
	});
};
