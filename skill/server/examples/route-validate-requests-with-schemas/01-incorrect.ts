// src/module/order/_service/place-order.ts
export const placeOrder = async (database: Database, mailSender: MailSender, params: PlaceOrderParams) => {
	// [!code error]
	if (!Number.isInteger(params.quantity)) return {status: "invalid_quantity"} as const;
	if (params.quantity < 1 || params.quantity > order_quantity_max) return {status: "invalid_quantity"} as const;

	const result = await database.transaction((transaction) => savePlacedOrder(transaction, params));
	if (result.status !== "placed") return result;

	await sendOrderMail(mailSender, {to: params.actor.email, template: "order-placed"});

	return result;
};
