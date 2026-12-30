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
	// [!code ++]
	if (result.status !== "placed") return result;

	await sendOrderMail(mailSender, {to: params.actor.email, template: "order-placed"});

	// [!code ++]
	const giftCount = await countGifts(database, {receiverId: params.receiverId});

	return {...result, giftCount} as const;
};
