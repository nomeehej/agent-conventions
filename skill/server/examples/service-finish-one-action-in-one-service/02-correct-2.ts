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

	if (order === undefined) return {status: "no-order"} as const;
	if (order.owner !== params.actor.id) return {status: "not-owner"} as const;

	// [!code ++]
	return placeOrder(database, mailSender, {productId: order.productId, quantity: order.quantity, actor: params.actor, now: params.now});
};
