import type {Node} from "oxc-parser";

import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {listEventProps} from "./event.ts";
import {isFunctionNode, listChoices, readCalleeName} from "./node.ts";
import type {FunctionLike} from "./node.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 하는 일이 없는 함수의 판정
//
// @desc  본문이 빈 블록이거나 `undefined`인 함수인지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isIdle = ({body}: FunctionLike): boolean => {
	if (body?.type === "BlockStatement") return body.body.length === 0;

	return body?.type === "Identifier" && body.name === "undefined";
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 인라인 함수의 판정
//
// @desc        함수 식이거나, 함수 식을 인자로 받은 호출이거나, `bind` 호출인지 확인합니다.
// @constraint  하는 일이 없는 함수는 이름을 지을 동작이 없으므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isInline = (node: Node): boolean => {
	if (isFunctionNode(node)) return !isIdle(node);
	if (node.type !== "CallExpression") return false;

	return readCalleeName(node) === "bind" || node.arguments.some((argument) => isFunctionNode(argument as Node));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 인라인 이벤트 함수의 검사
//
// @desc  `on*` 프롭에 화살표, 함수 식, 이를 감싼 호출, `bind` 호출을 바로 전달한 위치를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) =>
	listEventProps(file.program).flatMap((prop) =>
		listChoices(prop.value)
			.filter(isInline)
			.map((node): Fault => {
				const named = `on${prop.event}={handleRow${prop.event}}`;
				const message = `인라인 함수 대신 이름 붙인 핸들러를 넘깁니다. 예: ${named}, 호출부의 값이 필요하면 on${prop.event}={handleRow${prop.event}(row.id)}`;

				return {start: node.start, message};
			}),
	);
