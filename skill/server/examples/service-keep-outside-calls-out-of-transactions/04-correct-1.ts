// src/module/order/_service/refund-order.ts
import {lockOrder} from "@/module/order/_query/lock-order";
import {saveOrderCancellation} from "@/module/order/_query/save-order-cancellation";
import {saveRefund} from "@/module/refund/_query/save-refund";
import {saveStockChange} from "@/module/stock/_query/save-stock-change";

import type {Database} from "@/database/database";

interface RefundOrderParams {
	id: string;
	now: Date;
}

export const refundOrder = (database: Database, params: RefundOrderParams) =>
	database.transaction(async (transaction) => {
		const order = await lockOrder(transaction, params.id);

		if (order === undefined) return {status: "no-order"} as const;
		if (order.status !== "paid") return {status: "not-paid"} as const;

		await saveOrderCancellation(transaction, {id: order.id, canceledAt: params.now});
		await saveStockChange(transaction, {productId: order.productId, change: order.quantity});
		// [!code ++]
		await saveRefund(transaction, {orderId: order.id, amount: order.total, requestedAt: params.now});

		return {status: "refund-requested"} as const;
	});
