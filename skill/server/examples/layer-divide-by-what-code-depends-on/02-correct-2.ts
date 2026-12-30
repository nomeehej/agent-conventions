// src/module/order/_service/cancel-order.ts
import {saveStockChange} from "@/module/stock/_query/save-stock-change";
import {sendOrderMail} from "@/module/order/_service/send-order-mail";
import {validateOrderCancellation} from "@/module/order/_function/validate-order-cancellation";
import {lockOrder} from "@/module/order/_query/lock-order";
import {saveOrderCancellation} from "@/module/order/_query/save-order-cancellation";

import type {Database} from "@/database/database";
import type {MailSender} from "@/module/mail/_type/mail-sender";
import type {Actor} from "@/module/session/_type/actor";

interface CancelOrderParams {
	id: string;
	actor: Actor;
	now: Date;
}

export const cancelOrder = async (database: Database, mailSender: MailSender, params: CancelOrderParams) => {
	const result = await database.transaction(async (transaction) => {
		const order = await lockOrder(transaction, params.id);
		if (order === undefined) return {status: "no_order"} as const;

		// [!code ++]
		const cancellation = validateOrderCancellation({order, actor: params.actor, now: params.now});
		if (cancellation.status !== "accepted") return cancellation;

		await saveOrderCancellation(transaction, {id: order.id, canceledAt: params.now});
		await saveStockChange(transaction, {productId: order.productId, change: order.quantity});

		return {status: "canceled"} as const;
	});
	if (result.status !== "canceled") return result;

	await sendOrderMail(mailSender, {to: params.actor.email, template: "order-canceled"});

	return result;
};
