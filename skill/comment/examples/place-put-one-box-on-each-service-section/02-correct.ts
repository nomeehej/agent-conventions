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
	// [!code ++]
	// 선물 주문의 조회
	//
	// @constraint  탈퇴한 사용자에게는 선물을 보낼 수 없으며, findUser는 탈퇴한 사용자를 반환하지 않습니다.
	// ---------------------------------------------------------------------------------------------------------------------------------------
	const receiver = await findUser(database, params.receiverId);
	if (receiver === undefined) return {status: "no_user"} as const;

	// ---------------------------------------------------------------------------------------------------------------------------------------
	// [!code ++]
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
	// [!code ++]
	// 선물 주문의 후속
	//
	// @constraint  저장에 실패한 주문의 메일이 전송되지 않도록, 커밋한 후 메일을 보냅니다.
	// ---------------------------------------------------------------------------------------------------------------------------------------
	await sendOrderMail(mailSender, {to: params.actor.email, template: "order-placed"});

	// ---------------------------------------------------------------------------------------------------------------------------------------
	// [!code ++]
	// 선물 주문의 결과
	//
	// giftCount  받는 사용자가 받은 선물의 수입니다. 이번 선물이 포함됩니다.
	// ---------------------------------------------------------------------------------------------------------------------------------------
	const giftCount = await countGifts(database, {receiverId: params.receiverId});

	return {...result, giftCount} as const;
};
