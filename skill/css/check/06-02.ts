import type {AtRule} from "postcss";

import type {RuleCheck} from "../../check-kit/rules.ts";
import {listAncestors, parseStyle, startOf} from "./style.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 브레이크포인트 값 검사의 상수
//
// breakpoint_values  6.2가 정한 너비입니다.
// negation           조건을 뒤집어 넓은 화면에 적용하는 `not`입니다.
// prefix_feature     `max-width: 1023px` 꼴의 조건입니다. 표기는 Stylelint가 확인하므로 값과 방향만 확인합니다.
// range_feature      `width < 1024px`처럼 너비를 비교하는 조건입니다. 값이 앞에 있는 `640px <= width`도 포함합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const breakpoint_values = new Set(["1440px", "1024px", "640px"]);
const negation = /\bnot\b/;
const prefix_feature = /\(\s*(min|max)-(?:device-)?width\s*:\s*([^()]+?)\s*\)/g;
const range_feature = /\(\s*(?:([^()<>=]+?)\s*([<>]=?)\s*)?width(?:\s*([<>]=?)\s*([^()<>=]+?))?\s*\)/g;

const value_message = "브레이크포인트는 `1440px`, `1024px`, `640px`만 씁니다. 예: `@media (width < 1024px)`";
const direction_message = "좁아질 때만 덮어씁니다. `>=`, `<=`, `min-width` 대신 `@media (width < 1024px)`처럼 `<`로 씁니다";
const order_message = "브레이크포인트는 `1440px`, `1024px`, `640px`의 차례로 넓은 조건부터 둡니다";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 너비 조건
//
// value      비교하는 너비입니다. [format: 적힌 그대로의 값]
// isNarrow   값보다 좁은 화면에 적용하는 조건인 경우 참입니다.
// isAllowed  `<`나 `max-width`처럼 좁아지는 방향의 표기인 경우 참입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface WidthQuery {
	value: string;
	isNarrow: boolean;
	isAllowed: boolean;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// `@media`의 너비 조건 목록
//
// @desc     조건마다 값과 방향을 반환합니다.
// @example  ("(width >= 640px) and (max-width: 900px)") → [{value: "640px", …}, {value: "900px", …}]
// -----------------------------------------------------------------------------------------------------------------------------------------
const listWidthQueries = (params: string): WidthQuery[] => {
	const prefixed = [...params.matchAll(prefix_feature)].map((found) => ({
		value: found[2] ?? "",
		isNarrow: found[1] === "max",
		isAllowed: found[1] === "max",
	}));
	const ranged = [...params.matchAll(range_feature)].flatMap((found) => {
		const [, before, beforeSign, afterSign, after] = found;
		const left = before === undefined ? [] : [{value: before, isNarrow: beforeSign?.startsWith(">") ?? false, isAllowed: false}];
		const right = after === undefined ? [] : [{value: after, isNarrow: afterSign?.startsWith("<") ?? false, isAllowed: afterSign === "<"}];

		return [...left, ...right];
	});

	return [...prefixed, ...ranged];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 브레이크포인트 값 검사
//
// @desc  정하지 않은 너비, 넓어지는 방향의 조건, 좁은 조건 뒤에 둔 넓은 조건을 `@media`마다 하나씩 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const faults: {start: number; message: string}[] = [];
	let narrowest = Number.POSITIVE_INFINITY;

	parseStyle(file)?.walkAtRules("media", (atRule: AtRule) => {
		const queries = listWidthQueries(atRule.params);
		if (queries.length === 0) return;

		const isOuter = listAncestors(atRule).every((node) => node.type === "atrule" && (node as AtRule).name !== "media");
		const widest = queries.find((query) => query.isNarrow && isOuter);
		const width = Number.parseFloat(widest?.value ?? "");
		const message = [
			queries.some((query) => !breakpoint_values.has(query.value)) ? value_message : undefined,
			negation.test(atRule.params) || queries.some((query) => !query.isAllowed) ? direction_message : undefined,
			width > narrowest ? order_message : undefined,
		].find((found) => found !== undefined);

		if (message) faults.push({start: startOf(atRule), message});

		if (width < narrowest) narrowest = width;
	});

	return faults;
};
