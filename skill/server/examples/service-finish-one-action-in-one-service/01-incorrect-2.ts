// src/module/order/_service/repeat-order.ts
export const repeatOrder = async (database: Database, params: RepeatOrderParams) => {
	const order = await findOrder(database, params.id);
	if (order === undefined) return {status: "no_order"} as const;
	if (order.owner !== params.actor.id) return {status: "not_owner"} as const;

	// [!code error]
	return placeOrder(database, {productId: order.productId, quantity: order.quantity, actor: params.actor, now: params.now});
};
