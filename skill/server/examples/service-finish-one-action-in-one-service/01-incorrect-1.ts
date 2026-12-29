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
		// 접수 메일은 이 함수를 부른 쪽이 보냅니다.
		return {status: "placed", order} as const;
	});
};
