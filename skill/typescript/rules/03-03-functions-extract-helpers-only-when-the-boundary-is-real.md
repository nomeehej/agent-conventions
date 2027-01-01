---
layer: full
readWhen: 지역 함수를 새로 만들거나 풀거나 옮기거나 파일로 뺄 때
---

# 공유, 계산 반복, 필수 함수 형태, 깊이에 따른 보조 함수 추출

보조 함수는 두 곳 이상에서 쓰거나, 분기 셋, 타입 가드, 재귀처럼 함수가 필수이거나,
풀어 적으면 네 단계를 넘게 깊어질 때만 만듭니다.
필드 읽기, 항 하나의 비교, 함수 호출 하나는 두 번 적어도 묶지 않고, 받는 값까지 같으면 3.8을 따릅니다.

한 번만 쓰는 얕은 단계는 호출부에 둡니다.
대표 함수는 파일이 내보내는 함수이고 컴포넌트 파일에서는 컴포넌트입니다.
활성화된 프레임워크 규칙이 층마다 파일을 나누게 하면 부르는 곳이 하나여도 층마다 대표가 있습니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"대표 둘 이상이<br>부르는가?"} -- 예 --> r1("이름을 붙여 공유")
	q1 -- 아니요 --> q2{"함수 형태가<br>필수인가?"} -- 예 --> r2("대표 안 지역 함수")
	q2 -- 아니요 --> q3{"두 번 이상<br>쓰는가?"} -- 예 --> r2
	q3 -- 아니요 --> q4{"옮기면<br>깊어지는가?"} -- 예 --> r2
	q4 -- 아니요 --> r3("쓰는 자리에<br>그대로")
```

| 사유 | 조건 |
| --- | --- |
| 대표 둘 이상이 부름 | 서로 다른 대표가 같은 계산을 부름 |
| 함수 형태가 필수 | 분기 셋 이상인 판정, `value is T` 타입 가드, 재귀, 제너레이터, 동기 함수에서 부르는 비동기 함수 |
| 두 번 이상 씀 | 한 대표 안에서 값만 바꿔 같은 계산을 함. 식 하나여도 해당함 |
| 옮기면 깊어짐 | 쓰는 자리에 적은 코드가 대표 본문에서 콜백과 블록 네 단계를 넘게 겹침 |

깊이는 대표 본문 안에서 여러 줄에 걸친 콜백과 `if`, `for`, `try`, `switch` 블록을 하나씩 셉니다.
필드 읽기, 항이 하나인 비교, 함수 호출 하나는 두 번 적어도 새 함수로 묶지 않습니다.
이름이 식보다 더 알려 주는 내용이 없기 때문입니다.
받는 값까지 같은 계산은 함수로 묶지 않고 3.8을 따릅니다.
루트 `util`로 올릴 계산은 지역 함수로 두지 않고 3.6을 따릅니다.
파일로 뺀 함수는 바깥 변수, 훅, 컴포넌트 상태 없이도 뜻이 통해야 합니다.

## 지역 함수의 정리

쓰는 자리로 옮기는 지역 함수는 위 사유가 없는 함수뿐입니다.
이미 두 곳 이상에서 쓰는 지역 함수는 식 하나여도 풀어 적지 않습니다.
한 곳만 고치면 같은 계산의 결과가 서로 달라지기 때문입니다.
화면 요소를 반환하는 함수를 둘 수 있는지는 활성화된 프레임워크 규칙이 정합니다.

인자 없이 값을 돌려주는 지역 함수는 함수 대신 값으로 둡니다.
다음 함수는 인자가 없어도 함수로 둡니다.

- 분기 셋 이상인 판정처럼 함수 형태가 필수인 계산
- 시각이나 난수처럼 부를 때마다 값이 달라지는 계산
- 이벤트나 비동기 작업 뒤에 불러야 하는 계산

지역 함수를 추가할 때는 diff만 보지 않고 대표 전체의 지역 함수를 함께 읽습니다.
같은 입력을 보는 지역 함수가 이미 있으면 4.8에 따라 하나로 합칩니다.
후보는 7.1의 `check.mjs --notice`가 표시합니다.

## 추출을 검토하는 사유

| 추출을 검토하는 이유 | 처리 |
| --- | --- |
| `.map()` 콜백 하나에서만 쓰는 변환 | 네 단계를 넘지 않으면 그 콜백에 둡니다 |
| 한 번만 쓰는 값이 두 분기로 갈림 | 호출부에서 삼항 하나로 씁니다 |
| 값이 세 분기 이상으로 갈림 | 함수로 두고 분기마다 `return`으로 끝냅니다 |
| `.tsx` 파일의 요청 조립을 `.ts` 파일로 옮기고 싶음 | 사유가 아닙니다. 위 사유가 없으면 쓰는 자리에 둡니다 |

분기를 줄이려면 추출 전에 5.4와
4.8을 먼저 봅니다.

## 관련 규칙

- 3.4: 함수 배치
- 3.6: 루트 승격

참고: [John Carmack: Inlined Code](https://number-none.com/blow/john_carmack_on_inlined_code.html),
[Carson Gross: Locality of Behaviour](https://htmx.org/essays/locality-of-behaviour/),
[Sandi Metz: 잘못된 추상화](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction).

**Incorrect 1 (한 자리에서만 쓰는 단계를 함수로 떼어 내면 흐름이 파일 안에서 흩어집니다):**

```txt
page/orders/_function/build-order-summary.ts
  buildOrderSummary  내보낸 함수. 본문은 세 줄이고 나머지는 아래 함수로 옮김
  buildComparisonRows   buildOrderSummary만 부름
  buildStatusGroups  buildOrderSummary만 부름
  buildStockCard     buildOrderSummary만 부름
```

```ts
// page/orders/_function/build-order-summary.ts

export const buildOrderSummary = (params: BuildOrderSummaryParams): OrderSummaryContent => {
	return {
		metrics: buildComparisonRows(params),
		statusGroups: buildStatusGroups(params),
		stockCount: buildStockCard(params),
	};
};
```

**Correct 1 (한 번 쓰는 단계는 대표 본문에 두고 빈 줄로 나눕니다):**

```txt
page/orders/_function/build-order-summary.ts
  buildOrderSummary  내보낸 함수. 본문 안에 구획 상자 셋: 비교 행, 상태 그룹, 재고 수량
```

```ts
// page/orders/_function/build-order-summary.ts

export const buildOrderSummary = (params: BuildOrderSummaryParams): OrderSummaryContent => {
	const metrics = [
		{id: "orderAmount", label: "주문 금액", value: formatAmount(params.orderSummary.orderAmount)},
		{id: "orderCount", label: "주문 건수", value: params.orderSummary.orderCount},
	];

	const statusGroups = [
		{
			id: "product-status",
			title: "상품 상태",
			description: params.orderSummary.statusDescription,
			total: formatAmount(params.orderSummary.totalAmount),
			rows: metrics,
		},
	];

	return {metrics, statusGroups, stockCount: params.stockCount};
};
```

**Incorrect 2 (바뀐 값만 남기는 판정을 필드마다 다시 적습니다):**

```ts
// page/product-edit/_function/build-product-changes.ts

export const buildProductChanges = (product: Product, formValues: ProductFormValues): Partial<ProductFormValues> => {
	return {
		name: formValues.name === product.name ? undefined : formValues.name,
		categoryId: formValues.categoryId === product.categoryId ? undefined : formValues.categoryId,
	};
};
```

**Correct 2 (판정을 지역 함수 하나에 적고 필드마다 부릅니다):**

```ts
// page/product-edit/_function/build-product-changes.ts

export const buildProductChanges = (product: Product, formValues: ProductFormValues): Partial<ProductFormValues> => {
	const getChangedValue = (field: "name" | "categoryId") => (formValues[field] === product[field] ? undefined : formValues[field]);

	return {name: getChangedValue("name"), categoryId: getChangedValue("categoryId")};
};
```

**Incorrect 3 (한 번만 쓰는 함수를 콜백 안에 풀어 적어 다섯 단계로 겹칩니다):**

```ts
// page/orders/_function/start-order-sync.ts

export const startOrderSync = (socket: OrderSocket, orderViews: OrderView[]) => {
	socket.on("change", (event) => {
		event.orders.forEach((order) => {
			orderViews.forEach((orderView) => {
				order.lines.forEach((line) => {
					if (line.amount === 0) {
						orderView.removeLine(line.id);
						return;
					}

					orderView.saveLine(line);
				});
			});
		});
	});
};
```

**Correct 3 (주문 줄을 저장하는 단계를 지역 함수로 두어 콜백이 세 단계에서 끝납니다):**

```ts
// page/orders/_function/start-order-sync.ts

export const startOrderSync = (socket: OrderSocket, orderViews: OrderView[]) => {
	const saveLines = (order: Order, orderView: OrderView) => {
		order.lines.forEach((line) => {
			if (line.amount === 0) {
				orderView.removeLine(line.id);
				return;
			}

			orderView.saveLine(line);
		});
	};

	socket.on("change", (event) => {
		event.orders.forEach((order) => {
			orderViews.forEach((orderView) => {
				saveLines(order, orderView);
			});
		});
	});
};
```

**Correct (분기 셋인 판정은 한 번만 써도 대표 안 지역 함수로 두고 분기마다 `return`으로 끝냅니다):**

```ts
// page/orders/_function/build-order-status-metric.ts

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 상태의 요약 행 변환
//
// @desc        주문의 취소 여부와 마감 임박 여부에 따라 상태 문구를 정하며, 요약 행을 반환합니다.
// @constraint  취소된 주문은 마감이 임박한 경우에도 취소로 표시됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildOrderStatusMetric = (row: OrderRow): SummaryMetric => {
	const getStatusLabel = (): StatusLabel => {
		if (row.isCancelled) return "취소";
		if (row.isDueSoon) return "임박";

		return "진행";
	};

	return {id: row.id, label: row.name, value: getStatusLabel()};
};
```
