// src/module/order/_service/refund-order.ts
export const refundOrder = async (database: Database, paymentClient: PaymentClient, params: RefundOrderParams) => {
	const result = await database.transaction(async (transaction) => {
		const order = await lockOrder(transaction, params.id);

		if (order === undefined) return {status: "no-order"} as const;
		if (order.status !== "paid") return {status: "not-paid"} as const;

		await saveOrderCancellation(transaction, {id: order.id, canceledAt: params.now});
		await saveStockChange(transaction, {productId: order.productId, change: order.quantity});

		return {status: "refunded", amount: order.total} as const;
	});

	// [!code error]
	if (result.status === "refunded") await paymentClient.refund({orderId: params.id, amount: result.amount});

	return result;
};
