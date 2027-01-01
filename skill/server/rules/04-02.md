---
layer: brief
---

# 돌려주는 거절과 던지는 오류

입력, 저장된 상태, 바깥의 답으로 정해지는 거절은 `{status: "no_order"} as const`로 돌려주고, 일어나면 안 되는 오류만
던집니다.
거절의 `status`는 응답의 `code`가 되는 `snake_case` 까닭(`error`, `failed` 금지)이고 성공에도 이름을 붙이되, 거절이
없으면 값을 그대로 돌려줍니다.
`catch`는 `onError`, 타이머, 실패해도 성공인 바깥 호출, 묶음의 한 건, `/health`에만 둡니다.

던진 거절은 타입에 나타나지 않아서 부르는 쪽이 처리했는지 아무도 모릅니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"입력, 저장된 상태,<br>바깥의 답으로<br>정해지는가?"} -- 예 --> r1("status 로 돌려줌")
	q1 -- 아니요 --> r2("던짐")
```

| 상황 | 처리 |
| --- | --- |
| 대상이 없음, 남의 대상, 상태가 맞지 않음, 중복, 한도를 넘음 | 돌려줍니다 |
| 바깥 서버가 안 된다고 답함(카드 한도를 넘음) | 돌려줍니다 |
| DB나 바깥 서버가 답하지 않음 | 던집니다 |
| 코드가 맞으면 생기지 않는 상태 | 던집니다 |
| 거절이 없는 동작 | 값을 그대로 돌려줍니다. `status` 하나짜리 객체를 만들지 않습니다 |

## `status`의 모양

| 대상 | 기준 |
| --- | --- |
| 거절의 이름 | 응답의 `code`로 나가는 오류 코드입니다. `snake_case`로 까닭을 적습니다. `no_order`, `not_owner`, `too_late`입니다. `error`, `failed`는 쓰지 않습니다 |
| 거절의 문구에 표시할 값 | `values` 하나에 담습니다. `{status: "no_order", values: {order: params.id}}`입니다 |
| 성공의 이름 | 성공에도 이름을 붙입니다. `placed`, `canceled`입니다 |
| 성공과 함께 보낼 값 | 같은 객체의 필드로 둡니다. `{status: "placed", order}`입니다 |
| 타입 | `as const`로 적고 반환 타입은 추론에 맡깁니다 |

거절의 이름과 오류 코드가 같으면 핸들러가 이름을 짝짓지 않고 한 줄로 옮깁니다(3.4).
판단하는 function도 거절에는 같은 코드를 돌려줍니다.
service는 HTTP 상태를 알지 못하므로 코드의 이름만 돌려줍니다.

## `catch`를 두는 자리

| 자리 | 하는 일 |
| --- | --- |
| 앱의 `onError` | 기록하고 500으로 답합니다 |
| 타이머 | 기록하고 다음 차례를 기다립니다 |
| 실패해도 동작은 성공인 바깥 호출 | 기록하고 이어 갑니다 |
| 묶음으로 보내는 일 가운데 한 건의 실패 | 기록하고 다음 건으로 갑니다 |
| 답하는지를 묻는 확인(`/health`) | `status`로 바꾸고 503으로 답합니다 |

그 밖의 자리에서는 잡지 않습니다.
service에서 HTTP의 예외 클래스를 던지지 않습니다.

**Incorrect 1 (거절을 던져서 어떤 거절이 있는지 부르는 쪽의 타입에 없습니다):**

```ts
// src/module/order/_service/change-order-quantity.ts
export const changeOrderQuantity = (database: Database, params: ChangeOrderQuantityParams) =>
	database.transaction(async (transaction) => {
		const order = await lockOrder(transaction, params.id);
		if (order === undefined) throw new HTTPException(http_status.not_found);

		const change = validateOrderQuantityChange({order, actor: params.actor, quantity: params.quantity});
		if (change.status !== "accepted") throw new OrderNotChangeableError(change.status);

		const stock = await saveStockChange(transaction, {productId: order.productId, change: change.stockChange});
		if (stock === undefined) throw new NotEnoughStockError(order.productId);

		await saveOrderQuantity(transaction, {id: order.id, quantity: params.quantity, total: change.total});
	});
```

**Correct 1 (거절마다 오류 코드를 돌려줘서 핸들러가 빠짐없이 옮깁니다):**

```ts
// src/module/order/_service/change-order-quantity.ts
import {validateOrderQuantityChange} from "@/module/order/_function/validate-order-quantity-change";
import {lockOrder} from "@/module/order/_query/lock-order";
import {saveOrderQuantity} from "@/module/order/_query/save-order-quantity";
import {saveStockChange} from "@/module/stock/_query/save-stock-change";

import type {Database} from "@/database/database";
import type {Actor} from "@/module/session/_type/actor";

interface ChangeOrderQuantityParams {
	id: string;
	quantity: number;
	actor: Actor;
}

export const changeOrderQuantity = (database: Database, params: ChangeOrderQuantityParams) =>
	database.transaction(async (transaction) => {
		const order = await lockOrder(transaction, params.id);
		if (order === undefined) return {status: "no_order"} as const;

		const change = validateOrderQuantityChange({order, actor: params.actor, quantity: params.quantity});
		if (change.status !== "accepted") return change;

		const stock = await saveStockChange(transaction, {productId: order.productId, change: change.stockChange});
		if (stock === undefined) return {status: "not_enough_stock"} as const;

		await saveOrderQuantity(transaction, {id: order.id, quantity: params.quantity, total: change.total});

		return {status: "changed"} as const;
	});
```

```ts
// src/module/order/_function/validate-order-quantity-change.ts
import type {Order} from "@/module/order/_type/order";
import type {Actor} from "@/module/session/_type/actor";

interface OrderQuantityChangeParams {
	order: Order;
	actor: Actor;
	quantity: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 수량의 변경 가능 여부 확인
//
// @desc        주문의 소유자와 상태에 따라 수량을 변경할 수 있는지 확인하며, 재고의 변동량과 총 금액을 반환합니다.
// @constraint  총 금액은 현재의 가격이 아니라 주문 시점의 단가로 계산합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const validateOrderQuantityChange = (params: OrderQuantityChangeParams) => {
	if (params.order.owner !== params.actor.id) return {status: "not_owner"} as const;
	if (params.order.status !== "placed") return {status: "not_changeable"} as const;

	const price = params.order.total / params.order.quantity;

	return {status: "accepted", stockChange: params.order.quantity - params.quantity, total: price * params.quantity} as const;
};
```
