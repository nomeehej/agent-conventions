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

	// [!code ++]
	await sendOrderMail(mailSender, {to: params.actor.email, template: "order-placed"});

	return result;
};
