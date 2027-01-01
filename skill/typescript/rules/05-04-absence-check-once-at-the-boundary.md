---
layer: full
readWhen: 중간 함수에 `null`, `undefined` 검사를 넣으려 할 때
---

# 경계에서 한 번 하는 없음 검사

없음은 응답 매핑, `select`, search 스키마 같은 경계에서 한 번 검사해 타입으로 전달합니다.
컴포넌트는 다시 검사하지 않고 렌더에서 한 번 분기합니다.

화면의 응답 매핑, `select`, `combine`, search 스키마가 경계입니다.

## 판단 기준

| 경계가 정한 답 | 전달 타입 | 사용처 |
| --- | --- | --- |
| 기본값이 있음 | `number` | 5.2에 따라 채운 값을 사용합니다 |
| 없음을 화면에 표시 | `number \| undefined` | 중간 함수는 그대로 전달하고 렌더링 위치에서 한 번 분기합니다 |

없을 때 다른 화면을 렌더하는 분기는 유지합니다.
필요한 표시 상태이기 때문입니다.

## 재검사 기준

| 상황 | 처리 |
| --- | --- |
| 경계에서 이미 확인한 없음, 유한 수 조건 | 반복하지 않습니다. 유한 수 검사가 필요한 값은 5.3이 정합니다 |
| 새 계산, 외부 호출로 만든 값, 검증 후 변경, 외부 값 혼합 | 기존 보장이 적용되지 않는 조건을 해당 경계에서 확인합니다 |
| 한 함수가 같은 값의 없음을 두 번 이상 검사함 | 위에서 한 번 갈라 일찍 반환하고 아래는 좁혀진 값만 씁니다 |
| 여러 입력 경로가 각각 외부 값을 받음 | 각 경계에서 검증합니다 |

`unknown`은 검증 책임이 있는 경계에서 받습니다.
공개 입력 계약은 내부 호출 하나에 맞춰 좁히지 않습니다.

## 관련 규칙

- 4.8: 판정 결과를 전달하는 방법
- 1.5: 타입 좁히기

참고: [Alexis King: Parse, don't validate](https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/),
[Kotlin 문서: 없으면 일찍 반환하는 `?: return`](https://kotlinlang.org/docs/null-safety.html#elvis-operator).

**Incorrect 1 (경계가 타입을 좁히지 않으면 아래 함수마다 같은 값을 다시 검사합니다):**

```ts
// page/product-detail/_function/get-signed-tone.ts
export const getSignedTone = (value: number | null | undefined): Tone => {
	if (isNil(value) || value === 0) return "neutral";

	return value > 0 ? "positive" : "negative";
};
```

```ts
// page/product-detail/_function/format-signed-percent.ts
export const formatSignedPercent = (value: number | null | undefined) => {
	if (isNil(value)) return copy_empty_value_text;

	return `${value > 0 ? "+" : ""}${value}%`;
};
```

**Correct 1 (경계가 좁힌 `number`를 받으면 두 함수는 자기 판정만 남깁니다):**

```ts
// page/product-detail/_function/get-signed-tone.ts

export const getSignedTone = (value: number): Tone => {
	if (value === 0) return "neutral";

	return value > 0 ? "positive" : "negative";
};
```

```ts
// page/product-detail/_function/format-signed-percent.ts

// -----------------------------------------------------------------------------------------------------------------------------------------
// 부호가 있는 백분율 변환
//
// @desc     값의 부호에 따라 양수에만 +를 붙이며, 백분율 문자열을 반환합니다.
// @example  (12.5) → "+12.5%"
// @example  (0) → "0%"
// @example  (-3) → "-3%"
// -----------------------------------------------------------------------------------------------------------------------------------------
export const formatSignedPercent = (value: number) => `${value > 0 ? "+" : ""}${value}%`;
```

**Correct (없음을 읽는 자리는 화면을 렌더하는 분기 하나입니다):**

```tsx
// page/product-detail/product-detail-summary.tsx
{isNotNil(summary.changeRate) && (
	<Badge tone={getSignedTone(summary.changeRate)}>{formatSignedPercent(summary.changeRate)}</Badge>
)}
```
