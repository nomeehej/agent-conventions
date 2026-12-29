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

		// [!code ++]
		if (order === undefined) return {status: "no-order"} as const;

		const change = validateOrderQuantityChange({order, actor: params.actor, quantity: params.quantity});

		if (change.status !== "accepted") return change;

		const stock = await saveStockChange(transaction, {productId: order.productId, change: change.stockChange});

		if (stock === undefined) return {status: "not-enough-stock"} as const;

		await saveOrderQuantity(transaction, {id: order.id, quantity: params.quantity, total: change.total});

		return {status: "changed"} as const;
	});
