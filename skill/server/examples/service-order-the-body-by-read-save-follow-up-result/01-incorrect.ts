// src/module/order/_service/place-gift-order.ts
export const placeGiftOrder = async (database: Database, mailSender: MailSender, params: PlaceGiftOrderParams) => {
	const product = await findStock(database, params.productId);
	const receiver = await findUser(database, params.receiverId);
	// [!code error]
	const giftCount = await countGifts(database, {receiverId: params.receiverId});
	if (product === undefined) return {status: "no_product"} as const;
	if (receiver === undefined) return {status: "no_user"} as const;

	const id = crypto.randomUUID();
	const result = await database.transaction(async (transaction) => {
		const stock = await saveStockChange(transaction, {productId: params.productId, change: -params.quantity});
		if (stock === undefined) return {status: "not_enough_stock"} as const;

		const order = buildNewOrder({...params, id, price: stock.price});

		await saveOrder(transaction, order);
		await saveGift(transaction, {orderId: order.id, receiverId: params.receiverId});

		return {status: "placed", order} as const;
	});

	// [!code error]
	if (result.status === "placed") await sendOrderMail(mailSender, {to: params.actor.email, template: "order-placed"});

	return result.status === "placed" ? ({...result, giftCount} as const) : result;
};
