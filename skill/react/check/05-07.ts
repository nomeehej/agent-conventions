import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {listNodes} from "./node.ts";

const message = "`<>` 대신 react의 Fragment를 씁니다. 예: <Fragment><Row /></Fragment>";

// -----------------------------------------------------------------------------------------------------------------------------------------
// Fragment 단축 문법의 검사
//
// @desc  `<>`를 연 위치를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) =>
	listNodes(file.program).flatMap((node): Fault[] => (node.type === "JSXFragment" ? [{start: node.start, message}] : []));
