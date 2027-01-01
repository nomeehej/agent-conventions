---
layer: brief
---

# 조회, 저장, 후속, 결과의 차례로 적는 service의 본문

쓰는 service의 본문은 조회, 저장, 후속, 결과의 차례이고, 거절은 까닭을 안 줄 바로 아래에서 돌려줍니다.
응답에만 쓰는 읽기는 저장 뒤에 하고, 분기마다 저장과 후속이 다르면 service를 나눕니다.

거절을 돌려준 줄 아래로는 성공만 내려갑니다.

## 구성

| 차례 | 이름 | 두는 것 |
| --- | --- | --- |
| 1 | 조회 | 요청한 쪽에 따라 다른 규칙의 확인, 트랜잭션 밖의 읽기, 읽은 값의 판단과 거절 |
| 2 | 저장 | 저장할 값의 준비, 트랜잭션 하나, 트랜잭션이 돌려준 거절 |
| 3 | 후속 | 커밋한 뒤의 메일, 알림, 발행 |
| 4 | 결과 | 응답에만 쓰는 읽기와 `return` |

## 판단 기준

| 경우 | 처리 |
| --- | --- |
| 필요 없는 차례가 있음 | 건너뜁니다. 본문 전체가 트랜잭션 하나인 service에는 저장만 있습니다 |
| 읽기만 하는 service | 조회와 결과만 둡니다 |
| 판단에 쓰는 행을 잠가야 함 | 트랜잭션 안에서 잠그고 읽어서 판단합니다. 안의 차례는 4.3이 정합니다 |
| 저장하기 전에 불러야 하는 바깥 호출 | 저장의 맨 앞에 둡니다. 파일을 올리고 그 키를 저장하는 동작이 그 예입니다 |
| 결과를 다시 저장하는 바깥 호출 | 호출과 둘째 트랜잭션까지 저장에 둡니다 |
| 분기마다 저장과 후속이 다름 | 분기마다 service로 나눕니다. 네 차례에 맞지 않는 본문은 동작이 둘 이상 섞인 본문입니다 |
| 오래 쓰는 객체를 만드는 `create…` 함수 | 이 차례를 따르지 않습니다 |

## 유의 사항

- 긴 본문을 상자로 나누는 방법은 comment 1.5가 정합니다.
- 거절은 첫 쓰기 전에만 돌려줍니다. 트랜잭션에서 돌려준 거절은 되돌려지지 않고 커밋되기 때문입니다.
- 거절을 `if (result.status !== "placed") return result`로 먼저 돌려주고 후속을 들여쓰지 않습니다.
- 응답에만 쓰는 값은 저장하기 전에 읽지 않습니다. 저장한 내용이 빠진 값이 나가고, 거절할 요청에서도 읽습니다.

참고: [Mark Seemann: 읽기, 판단, 쓰기를 나누는
Impureim sandwich](https://blog.ploeh.dk/2020/03/02/impureim-sandwich/).

**Incorrect 1 (저장하기 전에 센 선물의 수를 돌려주고, 거절과 성공이 끝까지 함께 내려갑니다):**

```ts
// src/module/order/_service/place-gift-order.ts
export const placeGiftOrder = async (database: Database, mailSender: MailSender, params: PlaceGiftOrderParams) => {
	const product = await findStock(database, params.productId);
	const receiver = await findUser(database, params.receiverId);
	const giftCount = await countGifts(database, {receiverId: params.receiverId});
	if (product === undefined) return {status: "no_product"} as const;
	if (receiver === undefined) return {status: "no_user"} as const;

	const id = crypto.randomUUID();
	const result = await database.transaction(async (transaction) => {
		const stock = await saveStockChange(transaction, {productId: params.productId, change: -params.quantity});
		if (stock === undefined) return {status: "not_enough_stock"} as const;

		const order = buildNewOrder({...params, id, price: stock.price});

		await saveOrder(transaction, order);
		await saveGift(transaction, {orderId: order.id, receiverId: params.receiverId});

		return {status: "placed", order} as const;
	});

	if (result.status === "placed") await sendOrderMail(mailSender, {to: params.actor.email, template: "order-placed"});

	return result.status === "placed" ? ({...result, giftCount} as const) : result;
};
```

**Correct 1 (거절은 바로 아래 줄에서 끝나고, 저장한 뒤에 세어 이번 선물까지 돌려줍니다):**

```ts
// src/module/order/_service/place-gift-order.ts
import {countGifts} from "@/module/gift/_query/count-gifts";
import {saveGift} from "@/module/gift/_query/save-gift";
import {buildNewOrder} from "@/module/order/_function/build-new-order";
import {saveOrder} from "@/module/order/_query/save-order";
import {sendOrderMail} from "@/module/order/_service/send-order-mail";
import {findStock} from "@/module/stock/_query/find-stock";
import {saveStockChange} from "@/module/stock/_query/save-stock-change";
import {findUser} from "@/module/user/_query/find-user";

import type {Database} from "@/database/database";
import type {MailSender} from "@/module/mail/_type/mail-sender";
import type {Actor} from "@/module/session/_type/actor";

interface PlaceGiftOrderParams {
	productId: string;
	quantity: number;
	receiverId: string;
	actor: Actor;
	now: Date;
}

export const placeGiftOrder = async (database: Database, mailSender: MailSender, params: PlaceGiftOrderParams) => {
	const product = await findStock(database, params.productId);
	if (product === undefined) return {status: "no_product"} as const;

	const receiver = await findUser(database, params.receiverId);
	if (receiver === undefined) return {status: "no_user"} as const;

	const id = crypto.randomUUID();
	const result = await database.transaction(async (transaction) => {
		const stock = await saveStockChange(transaction, {productId: params.productId, change: -params.quantity});
		if (stock === undefined) return {status: "not_enough_stock"} as const;

		const order = buildNewOrder({...params, id, price: stock.price});

		await saveOrder(transaction, order);
		await saveGift(transaction, {orderId: order.id, receiverId: params.receiverId});

		return {status: "placed", order} as const;
	});
	if (result.status !== "placed") return result;

	await sendOrderMail(mailSender, {to: params.actor.email, template: "order-placed"});

	const giftCount = await countGifts(database, {receiverId: params.receiverId});

	return {...result, giftCount} as const;
};
```
