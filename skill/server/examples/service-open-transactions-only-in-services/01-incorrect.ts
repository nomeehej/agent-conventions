// src/module/order/_service/change-order-quantity.ts
export const changeOrderQuantity = async (database: Database, params: ChangeOrderQuantityParams) => {
	// [!code error]
	const order = await findOrder(database, params.id);

	if (order === undefined) return {status: "no-order"} as const;

	const change = validateOrderQuantityChange({order, actor: params.actor, quantity: params.quantity});

	if (change.status !== "accepted") return change;

	return database.transaction(async (transaction) => {
		const stock = await saveStockChange(transaction, {productId: order.productId, change: change.stockChange});

		if (stock === undefined) return {status: "not-enough-stock"} as const;

		await saveOrderQuantity(transaction, {id: order.id, quantity: params.quantity, total: change.total});

		return {status: "changed"} as const;
	});
};
