---
layer: brief
checkedBy: `check.ts --rule 4.3`(객체 구조분해, 이름만 붙인 `const`. 나머지 요소의 분해, 타입을 적은 `const`, 바뀌는 값, 좁혀 콜백에 넘기는 값은 제외)
---

# 객체 구조분해 대신 필드 체인 읽기

객체 필드는 구조분해나 별칭 없이 `product.name`처럼 읽습니다.
배열과 튜플, 러너의 fixture 매개변수만 풀어 씁니다.

```ts
const label = `${product.name} (${product.id})`;
```

값을 읽는 자리에서 어느 객체의 필드인지 바로 보여야 하기 때문입니다.

| 형태, 상황 | 처리 |
| --- | --- |
| 객체 구조분해 | 체인으로 읽습니다. 이름을 바꿔 꺼내는 `{status: orderStatus}`도 같습니다 |
| 같은 필드에 이름만 붙인 지역 `const` | 제거합니다. 필드를 그대로 읽는 것은 계산이 아닙니다. 선언된 상수에 다른 이름만 붙인 `const`도 같습니다. 계산 결과의 이름은 3.8이 정합니다 |
| 짧은 함수, 좁은 스코프 | 예외를 두지 않습니다 |
| 배열, 튜플 구조분해 | 유지합니다. `useState`와 `Object.entries`처럼 위치로 꺼내는 값에는 지워질 필드 이름이 없습니다 |
| 외부 러너가 콜백 매개변수로 fixture 의존성을 해석 | 그 매개변수만 구조분해를 유지하고 `@exception`은 적지 않습니다. 일반 객체와 콜백 본문까지 예외를 넓히지 않습니다 |
| 깊어서 읽기 어려운 체인 | 값을 꺼내는 곳에서 별칭으로 끊지 않고 `select`, `combine` 같은 변환 경계에서 형태를 줄입니다 |

**Incorrect 1 (이름을 바꿔 꺼내면 출처와 원래 이름이 함께 사라집니다):**

```ts
const {status: orderStatus, ownerId: orderOwnerId} = order;

if (orderStatus === "cancelled") notify(orderOwnerId);
```

**Correct 1 (체인으로 읽으면 출처가 쓰는 자리마다 남습니다):**

```ts
const buildOrderLine = (input: OrderLineInput): OrderLine => ({
	id: input.product.id,
	label: input.product.name,
	amount: input.product.price * input.quantity,
});

const calculateOrderTotal = (lines: OrderLine[]): OrderTotal => ({
	currency: pricing_default_currency,
	amount: sumBy(lines, (line) => line.amount),
});

if (order.status === "cancelled") notify(order.ownerId);
```

**Incorrect 2 (시그니처와 본문에서 구조분해하면 출처가 사라집니다):**

```ts
const buildOrderLine = ({product, quantity}: OrderLineInput): OrderLine => {
	const {name, price} = product;

	return {
		label: name,
		amount: price * quantity,
	};
};
```

**Correct 2 (배열과 튜플은 자리로 풀어도 됩니다):**

```ts
const [keyword, setKeyword] = useState("");

for (const [key, value] of Object.entries(target.searchParams)) {
	requestUrl.searchParams.set(key, value);
}
```

**Correct (외부 러너의 fixture 의존성 해석에 필요한 매개변수만 구조분해합니다):**

```ts
import { expect, test } from "@playwright/test";

import { Then, When } from "@test/_fixture/scenario";

test("제목이 표시됩니다", async ({ page }) => {
	When("주문 목록에 진입합니다");
	await page.goto("/orders");

	Then("목록 제목이 표시됩니다");
	await expect(page.getByRole("heading", { name: "주문 목록" })).toBeVisible();
});

test.use({
	baseURL: async ({ browserName }, use) => {
		await use(`http://localhost:3000/${browserName}`);
	},
});
```
