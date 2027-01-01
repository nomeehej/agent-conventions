---
layer: full
readWhen: 조회표(객체, `Map`)를 만들거나 바꿀 때
---

# 한 곳에서 쓸 값을 위한 조회표 제한

조회표(객체, `Map`)는 대응 자체가 도메인이나 외부 계약일 때만 둡니다.
라벨, 아이콘, 색처럼 그 밖의 값은 사용처에서 조건으로 선택합니다.

```mermaid
flowchart LR
	q1{"자리마다 값이<br>달라지는가?"} -- 예 --> q2{"대응 관계 자체가<br>도메인, 외부 계약인가?"} -- 예 --> r2("근거를 적고 조회표를 둠")
	q1 -- 아니요 --> r1("같은 값을 그대로 넘김")
	q2 -- 아니요 --> r3("사용처에서 조건으로 선택")
```

| 상황 | 처리 |
| --- | --- |
| 여러 키의 대응 관계 자체가 도메인이나 외부 계약임 | 이때만 조회표를 두고 선언 바로 위에 그 근거를 적습니다 |
| 외부 코드 값(API 코드, URL 값)의 대응 | 계약으로 봅니다 |
| 라벨, 아이콘, 색의 대응 | 계약으로 보지 않습니다 |
| 대응이 계약이 아니고 분기가 셋 이상임 | `return`으로 끝나는 함수를 씁니다(3.3) |
| 같은 대응을 둘 이상의 사용처가 읽음 | 경계에서 한 번 정해 필드로 전달합니다(4.8) |

참고: [Carson Gross: Locality of Behaviour](https://htmx.org/essays/locality-of-behaviour/).

**Incorrect 1 (한 곳의 프롭 값을 선택하려고 조회표를 만듭니다):**

```tsx
const chart_toolbar_variant_by_card_variant = {
	default: "default",
	fill: "default",
	dialog: "dialog",
} satisfies Record<ChartCardProps["variant"], ChartToolbarProps["variant"]>;

<Chart.Toolbar variant={chart_toolbar_variant_by_card_variant[props.variant]} />;
```

**Correct 1 (값이 달라지는 조건을 사용처에 적습니다):**

```tsx
<Chart.Toolbar variant={props.variant === "fill" ? "default" : props.variant} />;
```

**Incorrect 2 (계약 조회표를 근거 없이 둡니다):**

```ts
const order_status_by_api_code = {
	P: "pending",
	C: "completed",
	D: "cancelled",
} as const satisfies Record<OrderStatusCode, OrderStatus>;
```

**Correct 2 (외부 코드와 화면 상태의 대응 관계가 계약이면 이유를 남기고 조회표를 둡니다):**

```ts
// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 상태 코드의 조회표
//
// @exception  GET /orders의 상태 코드를 화면의 상태로 변환하는 API 계약이므로, 조회표를 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const order_status_by_api_code = {
	P: "pending",
	C: "completed",
	D: "cancelled",
} as const satisfies Record<OrderStatusCode, OrderStatus>;
```
