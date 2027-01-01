import type {RuleCheck} from "../../check-kit/rules.ts";
import {parseStyle, startOf} from "./style.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 층 토큰 검사의 상수
//
// layer_value  층 토큰 하나를 가리키거나 값을 되돌리는 `z-index`의 값입니다. MUI의 `--mui-zIndex-modal`도 층 토큰입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const layer_value = /^(?:auto|inherit|initial|unset|revert|revert-layer|var\(\s*--[\w-]*z-?index[\w-]*\s*(?:,[^()]*(?:\([^()]*\))?)?\))$/i;
const message = "`z-index`는 숫자나 계산 없이 `var(--app-z-index-sticky)`처럼 층 토큰을 씁니다. MUI 컴포넌트에는 `theme.zIndex`를 씁니다";

// -----------------------------------------------------------------------------------------------------------------------------------------
// `z-index` 층 토큰 검사
//
// @desc  층 토큰이 아닌 값을 쓴 `z-index` 선언을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const faults: {start: number; message: string}[] = [];

	parseStyle(file)?.walkDecls(/^z-index$/i, (decl) => {
		if (!layer_value.test(decl.value.trim())) faults.push({start: startOf(decl), message});
	});

	return faults;
};
