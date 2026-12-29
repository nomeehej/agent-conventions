// src/module/order/_query/load-product-sales.ts
export const loadProductSales = (database: Database, params: {since: Date}) =>
	database
		.select({productId: orderTable.productId, count: count(), total: sum(orderTable.total)})
		.from(orderTable)
		// [!code error]
		.where(and(eq(orderTable.status, "paid"), gte(orderTable.placedAt, params.since)))
		.groupBy(orderTable.productId);
