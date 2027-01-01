---
layer: brief
checkedBy: `check.mjs`(상자의 수, 구획의 이름과 차례)
---

# 긴 service의 구획마다 두는 상자 하나

트랜잭션이 있고 본문이 30줄 이상(주석 제외)인 내보낸 service만 본문의 조회, 저장, 후속, 결과 구획의 첫 문장 위에 이
차례로 `선물 주문의 저장` 꼴의 상자를 하나씩, 넷까지 두되, 이름과 코드로 설명되는 구획과 구획이 하나뿐인 본문에는 두지
않습니다.
그 구획의 코드에 해당하는 `@constraint`, `@caution`, `@exception`, `@temporary`는 구획 상자에 적고, 함수의 상자에는
`@desc`, `@ref`, 함수 전체의 사실만 남깁니다.
상자에는 그 구획에서 선언한 이름만 적고, 트랜잭션 콜백 안의 사실은 콜백 안이 아니라 저장의 상자에 적습니다.

함수의 상자에 모든 사실을 모으면 어느 줄에 해당하는 사실인지 본문에서 다시 찾아야 하기 때문입니다.

## 구성

| 구획 | 제목의 예 | 구획에 있는 코드 |
| --- | --- | --- |
| 조회 | 선물 주문의 조회 | 트랜잭션 밖의 읽기와 그 값으로 정하는 거절 |
| 저장 | 선물 주문의 저장 | 저장할 값의 준비, 트랜잭션, 트랜잭션이 반환한 거절 |
| 후속 | 선물 주문의 후속 | 커밋한 뒤의 메일, 알림, 발행 |
| 결과 | 선물 주문의 결과 | 응답에만 쓰는 읽기와 `return` |

없는 구획은 건너뛰고, 있는 구획은 이 차례를 지킵니다.

## 판단 기준

| 조건 | 처리 |
| --- | --- |
| 트랜잭션이 없거나 본문이 30줄보다 짧은 service인 경우 | 본문에 상자를 두지 않습니다. 사실은 함수의 상자에 적습니다 |
| 구획의 이름과 코드가 모두 스스로 설명되는 경우 | 그 구획의 상자를 두지 않습니다 |
| 구획이 하나뿐인 경우 | 본문에 상자를 두지 않습니다. 함수의 상자와 내용이 겹칩니다 |
| 구획 하나에 상자가 둘 이상 필요하거나 차례가 섞이는 경우 | service를 동작마다 나눕니다 |

- 줄 수를 셀 때 본문의 주석은 제외합니다.
- `@constraint`, `@caution`, `@exception`, `@temporary`는 그 코드가 있는 구획의 상자에 적습니다.
  함수의 상자에 같은 사실을 남기지 않습니다.
- 함수의 상자에는 `@desc`, `@ref`, 함수 전체에 해당하는 사실만 적습니다.
- 트랜잭션의 콜백 안에는 상자를 두지 않습니다. 콜백 안의 사실은 저장의 상자에 적습니다.

**Incorrect 1 (제약과 주의 사항이 함수의 상자에 모여 있어서 어느 줄의 사실인지 알 수 없습니다):**

```ts
// src/module/order/_service/place-gift-order.ts
import {validateCouponRedemption} from "@/module/coupon/_function/validate-coupon-redemption";
import {lockCoupon} from "@/module/coupon/_query/lock-coupon";
import {saveCouponRedemption} from "@/module/coupon/_query/save-coupon-redemption";
import {countGifts} from "@/module/gift/_query/count-gifts";
import {saveGift} from "@/module/gift/_query/save-gift";
import {buildNewOrder} from "@/module/order/_function/build-new-order";
import {saveOrder} from "@/module/order/_query/save-order";
import {sendOrderMail} from "@/module/order/_service/send-order-mail";
import {lockStocks} from "@/module/stock/_query/lock-stocks";
import {saveStockChange} from "@/module/stock/_query/save-stock-change";
import {findUser} from "@/module/user/_query/find-user";

import type {Database} from "@/database/database";
import type {MailSender} from "@/module/mail/_type/mail-sender";
import type {Actor} from "@/module/session/_type/actor";

interface PlaceGiftOrderParams {
	productId: string;
	quantity: number;
	receiverId: string;
	couponCode: string;
	actor: Actor;
	now: Date;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선물 주문
//
// @desc        받는 사용자에게 보낼 주문을 저장하고, 주문한 사용자에게 메일을 보냅니다.
// @constraint  탈퇴한 사용자에게는 선물을 보낼 수 없으며, findUser는 탈퇴한 사용자를 반환하지 않습니다.
// @constraint  쿠폰 하나는 한 번만 사용할 수 있으므로, 쿠폰의 행을 먼저 잠급니다.
// @caution     잠그지 않은 가격으로 쿠폰을 확인하면, 쿠폰의 최소 금액보다 적은 주문이 저장될 수 있습니다.
// @constraint  저장에 실패한 주문의 메일이 전송되지 않도록, 커밋한 후 메일을 보냅니다.
// @constraint  선물의 수에는 이번 선물이 포함됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const placeGiftOrder = async (database: Database, mailSender: MailSender, params: PlaceGiftOrderParams) => {
	const receiver = await findUser(database, params.receiverId);
	if (receiver === undefined) return {status: "no_user"} as const;

	const id = crypto.randomUUID();
	const result = await database.transaction(async (transaction) => {
		const coupon = await lockCoupon(transaction, params.couponCode);
		if (coupon === undefined) return {status: "no_coupon"} as const;

		const [stock] = await lockStocks(transaction, [params.productId]);
		if (stock === undefined) return {status: "no_product"} as const;

		const judgment = validateCouponRedemption({coupon, total: stock.price * params.quantity, now: params.now});
		if (judgment.status !== "accepted") return judgment;

		const changed = await saveStockChange(transaction, {productId: params.productId, change: -params.quantity});
		if (changed === undefined) return {status: "not_enough_stock"} as const;

		const order = buildNewOrder({...params, id, price: stock.price, discount: coupon.discount});

		await saveOrder(transaction, order);
		await saveGift(transaction, {orderId: order.id, receiverId: params.receiverId});
		await saveCouponRedemption(transaction, {code: coupon.code, redeemedAt: params.now});

		return {status: "placed", order} as const;
	});
	if (result.status !== "placed") return result;

	await sendOrderMail(mailSender, {to: params.actor.email, template: "order-placed"});

	const giftCount = await countGifts(database, {receiverId: params.receiverId});

	return {...result, giftCount} as const;
};
```

**Correct 1 (사실마다 그 코드가 있는 구획의 상자에 적습니다):**

```ts
// src/module/order/_service/place-gift-order.ts
import {validateCouponRedemption} from "@/module/coupon/_function/validate-coupon-redemption";
import {lockCoupon} from "@/module/coupon/_query/lock-coupon";
import {saveCouponRedemption} from "@/module/coupon/_query/save-coupon-redemption";
import {countGifts} from "@/module/gift/_query/count-gifts";
import {saveGift} from "@/module/gift/_query/save-gift";
import {buildNewOrder} from "@/module/order/_function/build-new-order";
import {saveOrder} from "@/module/order/_query/save-order";
import {sendOrderMail} from "@/module/order/_service/send-order-mail";
import {lockStocks} from "@/module/stock/_query/lock-stocks";
import {saveStockChange} from "@/module/stock/_query/save-stock-change";
import {findUser} from "@/module/user/_query/find-user";

import type {Database} from "@/database/database";
import type {MailSender} from "@/module/mail/_type/mail-sender";
import type {Actor} from "@/module/session/_type/actor";

interface PlaceGiftOrderParams {
	productId: string;
	quantity: number;
	receiverId: string;
	couponCode: string;
	actor: Actor;
	now: Date;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선물 주문
//
// @desc  받는 사용자에게 보낼 주문을 저장하고, 주문한 사용자에게 메일을 보냅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const placeGiftOrder = async (database: Database, mailSender: MailSender, params: PlaceGiftOrderParams) => {
	// ---------------------------------------------------------------------------------------------------------------------------------------
	// 선물 주문의 조회
	//
	// @constraint  탈퇴한 사용자에게는 선물을 보낼 수 없으며, findUser는 탈퇴한 사용자를 반환하지 않습니다.
	// ---------------------------------------------------------------------------------------------------------------------------------------
	const receiver = await findUser(database, params.receiverId);
	if (receiver === undefined) return {status: "no_user"} as const;

	// ---------------------------------------------------------------------------------------------------------------------------------------
	// 선물 주문의 저장
	//
	// @constraint  쿠폰 하나는 한 번만 사용할 수 있으므로, 쿠폰의 행을 먼저 잠급니다.
	// @caution     잠그지 않은 가격으로 쿠폰을 확인하면, 쿠폰의 최소 금액보다 적은 주문이 저장될 수 있습니다.
	// ---------------------------------------------------------------------------------------------------------------------------------------
	const id = crypto.randomUUID();
	const result = await database.transaction(async (transaction) => {
		const coupon = await lockCoupon(transaction, params.couponCode);
		if (coupon === undefined) return {status: "no_coupon"} as const;

		const [stock] = await lockStocks(transaction, [params.productId]);
		if (stock === undefined) return {status: "no_product"} as const;

		const judgment = validateCouponRedemption({coupon, total: stock.price * params.quantity, now: params.now});
		if (judgment.status !== "accepted") return judgment;

		const changed = await saveStockChange(transaction, {productId: params.productId, change: -params.quantity});
		if (changed === undefined) return {status: "not_enough_stock"} as const;

		const order = buildNewOrder({...params, id, price: stock.price, discount: coupon.discount});

		await saveOrder(transaction, order);
		await saveGift(transaction, {orderId: order.id, receiverId: params.receiverId});
		await saveCouponRedemption(transaction, {code: coupon.code, redeemedAt: params.now});

		return {status: "placed", order} as const;
	});
	if (result.status !== "placed") return result;

	// ---------------------------------------------------------------------------------------------------------------------------------------
	// 선물 주문의 후속
	//
	// @constraint  저장에 실패한 주문의 메일이 전송되지 않도록, 커밋한 후 메일을 보냅니다.
	// ---------------------------------------------------------------------------------------------------------------------------------------
	await sendOrderMail(mailSender, {to: params.actor.email, template: "order-placed"});

	// ---------------------------------------------------------------------------------------------------------------------------------------
	// 선물 주문의 결과
	//
	// giftCount  받는 사용자가 받은 선물의 수입니다. 이번 선물이 포함됩니다.
	// ---------------------------------------------------------------------------------------------------------------------------------------
	const giftCount = await countGifts(database, {receiverId: params.receiverId});

	return {...result, giftCount} as const;
};
```
