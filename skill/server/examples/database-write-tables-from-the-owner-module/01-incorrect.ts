// src/module/order/_query/save-order.ts
export const saveOrder = async (database: Database, order: Order) => {
	await database.insert(orderTable).values(order);
	// [!code error]
	await database.update(stockTable).set({count: sql`${stockTable.count} - ${order.quantity}`}).where(eq(stockTable.productId, order.productId));
};
