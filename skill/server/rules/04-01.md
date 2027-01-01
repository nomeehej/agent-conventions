---
layer: brief
---

# 업무 동작 하나를 끝까지 맡는 service

service 하나가 업무 동작 하나를 커밋 뒤의 메일과 캐시 비우기까지 맡습니다.
함께 저장할 service는 `transaction`을 넘겨 부르고, 바깥 호출을 하는 service는 트랜잭션에서 부르지 않되 함께 저장해야
하면 그 호출을 행으로 바꿉니다.
거절할 수 있는 service는 첫 쓰기보다 앞에서 부르고, 규칙이 다른 동작은 `boolean` 인자로 합치지 않습니다.

부르는 쪽이 이어서 해야 하는 일을 남기면 둘째로 부르는 쪽이 그 일을 빠뜨립니다.

## 하나의 동작에 드는 것

| 일 | 자리 |
| --- | --- |
| 대상을 찾고 잠금 | service가 query를 부릅니다 |
| 되는지 판단 | service가 function을 부릅니다 |
| 함께 바뀌는 표를 모두 씀 | 같은 트랜잭션에서 query를 부릅니다 |
| 저장 뒤의 메일, 알림, 캐시 비우기 | 같은 service에서 커밋한 뒤 |
| 결과의 이름 | `status`로 돌려줍니다 |

본문에 적는 차례는 4.6이 정합니다.

## service가 service를 부를 때

| 경우 | 처리 |
| --- | --- |
| 부르려는 동작이 이 동작의 일부이고 함께 저장되어야 함 | 그 service를 부르고 첫 인자로 내 `transaction`을 넘깁니다 |
| 그 service가 바깥 호출을 함 | 트랜잭션 안에서 부르지 않습니다. 함께 저장해야 하면 그 바깥 호출을 행으로 저장하게 바꿉니다(4.4) |
| 그 service가 거절할 수 있음 | 첫 쓰기보다 앞에서 부릅니다(4.3) |
| 두 service가 같은 여러 단계를 되풀이함 | 그 단계를 이름 붙인 service로 뺍니다 |
| 이름이 비슷할 뿐 규칙이 다름 | 따로 둡니다. 갈림을 `boolean` 인자로 합치지 않습니다 |

## 읽는 service

읽기만 하는 service는 보여 줘도 되는지를 정하고 필요한 행을 모읍니다.
query 하나를 그대로 부르는 것으로 끝나도 됩니다.

**Incorrect 1 (메일을 부르는 쪽에 맡겨서 다시 주문하기에는 메일이 나가지 않습니다):**

```ts
// src/module/order/_service/place-order.ts
export const placeOrder = (database: Database, params: PlaceOrderParams) => {
	const id = crypto.randomUUID();

	return database.transaction(async (transaction) => {
		const product = await findStock(transaction, params.productId);
		if (product === undefined) return {status: "no_product"} as const;

		const stock = await saveStockChange(transaction, {productId: params.productId, change: -params.quantity});
		if (stock === undefined) return {status: "not_enough_stock"} as const;

		const order = buildNewOrder({...params, id, price: stock.price});

		await saveOrder(transaction, order);

		return {status: "placed", order} as const;
	});
};
```

```ts
// src/module/order/_service/repeat-order.ts
export const repeatOrder = async (database: Database, params: RepeatOrderParams) => {
	const order = await findOrder(database, params.id);
	if (order === undefined) return {status: "no_order"} as const;
	if (order.owner !== params.actor.id) return {status: "not_owner"} as const;

	return placeOrder(database, {productId: order.productId, quantity: order.quantity, actor: params.actor, now: params.now});
};
```

**Correct 1 (service가 메일까지 끝내서 부르는 쪽에 남는 일이 없습니다):**

```ts
// src/module/order/_service/place-order.ts
import {buildNewOrder} from "@/module/order/_function/build-new-order";
import {saveOrder} from "@/module/order/_query/save-order";
import {sendOrderMail} from "@/module/order/_service/send-order-mail";
import {findStock} from "@/module/stock/_query/find-stock";
import {saveStockChange} from "@/module/stock/_query/save-stock-change";

import type {Database} from "@/database/database";
import type {MailSender} from "@/module/mail/_type/mail-sender";
import type {Actor} from "@/module/session/_type/actor";

interface PlaceOrderParams {
	productId: string;
	quantity: number;
	actor: Actor;
	now: Date;
}

export const placeOrder = async (database: Database, mailSender: MailSender, params: PlaceOrderParams) => {
	const id = crypto.randomUUID();

	const result = await database.transaction(async (transaction) => {
		const product = await findStock(transaction, params.productId);
		if (product === undefined) return {status: "no_product"} as const;

		const stock = await saveStockChange(transaction, {productId: params.productId, change: -params.quantity});
		if (stock === undefined) return {status: "not_enough_stock"} as const;

		const order = buildNewOrder({...params, id, price: stock.price});

		await saveOrder(transaction, order);

		return {status: "placed", order} as const;
	});
	if (result.status !== "placed") return result;

	await sendOrderMail(mailSender, {to: params.actor.email, template: "order-placed"});

	return result;
};
```

```ts
// src/module/order/_service/repeat-order.ts
import {findOrder} from "@/module/order/_query/find-order";
import {placeOrder} from "@/module/order/_service/place-order";

import type {Database} from "@/database/database";
import type {MailSender} from "@/module/mail/_type/mail-sender";
import type {Actor} from "@/module/session/_type/actor";

interface RepeatOrderParams {
	id: string;
	actor: Actor;
	now: Date;
}

export const repeatOrder = async (database: Database, mailSender: MailSender, params: RepeatOrderParams) => {
	const order = await findOrder(database, params.id);
	if (order === undefined) return {status: "no_order"} as const;
	if (order.owner !== params.actor.id) return {status: "not_owner"} as const;

	return placeOrder(database, mailSender, {productId: order.productId, quantity: order.quantity, actor: params.actor, now: params.now});
};
```
