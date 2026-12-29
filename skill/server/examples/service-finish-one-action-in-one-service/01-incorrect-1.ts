// src/module/order/_service/place-order.ts
export const placeOrder = (database: Database, params: PlaceOrderParams) => {
	const id = crypto.randomUUID();

	return database.transaction(async (transaction) => {
		const product = await findStock(transaction, params.productId);
		if (product === undefined) return {status: "no-product"} as const;

		const stock = await saveStockChange(transaction, {productId: params.productId, change: -params.quantity});
		if (stock === undefined) return {status: "not-enough-stock"} as const;

		const order = buildNewOrder({...params, id, price: stock.price});

		await saveOrder(transaction, order);

		// [!code error]
		return {status: "placed", order} as const;
	});
};
