// src/module/order/_query/cancel-order.ts
export const cancelOrder = (database: Database, params: {id: string; canceledAt: Date}) =>
	// [!code error]
	database.transaction(async (transaction) => {
		const orders = await transaction.select().from(orderTable).where(eq(orderTable.id, params.id)).for("no key update");

		// [!code error]
		if (orders.at(0)?.status === "canceled") return {status: "already-canceled"} as const;

		await transaction.update(orderTable).set({status: "canceled", canceledAt: params.canceledAt}).where(eq(orderTable.id, params.id));

		return {status: "canceled"} as const;
	});
