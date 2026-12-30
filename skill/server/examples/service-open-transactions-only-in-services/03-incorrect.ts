// src/module/order/_service/place-order.ts
export const placeOrder = async (database: Database, mailSender: MailSender, params: PlaceOrderParams) => {
	const id = crypto.randomUUID();

	const result = await database.transaction(async (transaction) => {
		const product = await findStock(transaction, params.productId);
		if (product === undefined) return {status: "no_product"} as const;

		const order = buildNewOrder({...params, id, price: product.price});

		await saveOrder(transaction, order);

		const stock = await saveStockChange(transaction, {productId: params.productId, change: -params.quantity});
		// [!code error]
		if (stock === undefined) return {status: "not_enough_stock"} as const;

		return {status: "placed", order} as const;
	});
	if (result.status !== "placed") return result;

	await sendOrderMail(mailSender, {to: params.actor.email, template: "order-placed"});

	return result;
};
