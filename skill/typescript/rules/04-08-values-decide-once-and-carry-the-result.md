---
layer: brief
---

# 반복 판정 대신 판정 결과의 데이터 전달

같은 판정, 정규화, 포맷은 값이 들어오는 경계에서 한 번 해 필드로 전달합니다.
사용처는 다시 하거나 공유 보조 함수로 빼지 않고 그 필드를 읽습니다.
외부 응답과 DTO는 바꾸지 않고, 소유자가 둘이면 3.6을 따릅니다.

```ts
const rows = orders.map((order) => ({...order, tone: getOrderTone(order)}));
```

이 규칙은 경계 하나가 먹이는 한 소유자 안의 사용처에만 적용합니다.
소유자 둘이 같은 계산을 쓰면 3.6을 따릅니다.

| 반복되는 처리 | 변경 |
| --- | --- |
| 포맷한 문자열을 사용처가 다시 파싱, 포맷 | 경계에서 한 번 포맷하고 그대로 사용합니다 |
| 정리한 값을 사용처가 다시 `trim` | 경계에서 한 번 정리합니다 |
| 두 함수가 같은 판정 함수를 호출 | 항목에 판정 결과를 담습니다. 두 함수가 그 결과를 읽습니다 |
| 전달된 결과 옆에 `?? 다시 판정` 폴백 | 폴백을 제거합니다 |

결과를 담을 필드가 없으면 소유자가 만드는 내부 항목 형태에 추가합니다.
외부 응답, 생성된 DTO, 공개 요청 계약을 바꾸거나 공유 캐시 원본을 직접 수정하지 않습니다.

참고: [Alexis King: Parse, don't validate](https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/).

**Incorrect 1 (경계에서 포맷한 값을 사용처가 다시 파싱해 포맷합니다):**

```ts
// page/product-detail/product-detail-page.tsx
const productSummary = {averageRate: formatPercent(responseProductSummarySuspense.data.changeRate)};
```

```ts
// page/product-detail/_function/build-summary-rows.ts
const rows = [{id: "changeRate", value: formatPercent(productSummary.averageRate)}];
```

**Correct 1 (경계에서 한 번 포맷하면 사용처는 전달된 값을 그대로 씁니다):**

```ts
// page/product-detail/product-detail-page.tsx
const productSummary = {averageRate: formatPercent(responseProductSummarySuspense.data.changeRate)};
```

```ts
// page/product-detail/_function/build-summary-rows.ts
const rows = [{id: "changeRate", value: productSummary.averageRate}];
```

**Incorrect 2 (같은 색 판정을 범례와 차트 둘에서 하고 폴백으로 한 번 더 합니다):**

```ts
const legendSeries = seriesItems.map((series, seriesIndex) => ({
	id: series.id,
	colorToken: getSeriesColorToken(series.role, seriesIndex),
}));

const chartSeries = seriesItems.map((series, index) => ({
	id: series.id,
	colorToken: colorTokenById.get(series.id) ?? getSeriesColorToken(series.role, index),
}));
```

**Correct 2 (경계에서 한 번 정해 항목에 담으면 차트는 읽기만 합니다):**

```ts
const comparisonSeries = seriesItems.map((series, seriesIndex) => ({
	...series,
	colorToken: getSeriesColorToken(series.role, seriesIndex),
}));

const chartSeries = comparisonSeries.map((series) => ({
	id: series.id,
	colorToken: series.colorToken,
}));
```
