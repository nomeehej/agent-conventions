// src/module/order/_service/change-order-quantity.ts
export const changeOrderQuantity = (database: Database, params: ChangeOrderQuantityParams) =>
	database.transaction(async (transaction) => {
		const order = await lockOrder(transaction, params.id);

		// [!code error]
		if (order === undefined) throw new HTTPException(http_status.not_found);

		const change = validateOrderQuantityChange({order, actor: params.actor, quantity: params.quantity});

		if (change.status !== "accepted") throw new OrderNotChangeableError(change.status);

		const stock = await saveStockChange(transaction, {productId: order.productId, change: change.stockChange});

		if (stock === undefined) throw new NotEnoughStockError(order.productId);

		await saveOrderQuantity(transaction, {id: order.id, quantity: params.quantity, total: change.total});
	});
