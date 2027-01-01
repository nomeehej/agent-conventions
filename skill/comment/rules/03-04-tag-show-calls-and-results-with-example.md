---
layer: brief
---

# 호출과 결과를 적는 `@example`

여러 곳에서 부르는 값 함수에는 호출과 결과를 `@example  (null) → "-"`처럼 함수 이름 없이 한 줄에 하나씩, 네 줄까지
적습니다.
문자열 결과는 따옴표로 감싸고, `→`는 `@example`에만 씁니다.

문자열 결과는 따옴표로 감싸고, `→`는 `@example`에만 씁니다.
반올림과 빈 값의 결과는 문장보다 예시가 정확하기 때문입니다.

| 항목 | 기준 |
| --- | --- |
| 형식 | `(인자) → 결과`. 함수의 이름은 적지 않습니다 |
| 개수 | 예시마다 한 줄씩 네 줄까지입니다 |
| 결과 | 문자열은 따옴표로 감싸고, 객체는 코드의 형식으로 적습니다 |

- 화살표 `→`는 `@example`에만 씁니다.

참고: [JSDoc: @example](https://jsdoc.app/tags-example).

**Incorrect 1 (반올림과 빈 값의 결과를 알 수 없습니다):**

```ts
// src/util/number/format-quantity.ts

// -----------------------------------------------------------------------------------------------------------------------------------------
// 수량의 표시용 문자열 생성
//
// @desc  수량에 천 단위 쉼표를 추가하고 소수 둘째 자리로 반올림하며, 변환된 문자열을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const formatQuantity = (quantity: number | null): string => {
	if (quantity === null) return empty_display_text;

	return quantity.toLocaleString("ko-KR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
};
```

**Correct 1 (호출마다 결과를 한 줄로 적습니다):**

```ts
// src/util/number/format-quantity.ts

// -----------------------------------------------------------------------------------------------------------------------------------------
// 수량의 표시용 문자열 생성
//
// @desc     수량에 천 단위 쉼표를 추가하고 소수 둘째 자리로 반올림하며, 변환된 문자열을 반환합니다.
// @example  (1234.567) → "1,234.57"
// @example  (0) → "0.00"
// @example  (null) → "-"
// -----------------------------------------------------------------------------------------------------------------------------------------
export const formatQuantity = (quantity: number | null): string => {
	if (quantity === null) return empty_display_text;

	return quantity.toLocaleString("ko-KR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
};
```
