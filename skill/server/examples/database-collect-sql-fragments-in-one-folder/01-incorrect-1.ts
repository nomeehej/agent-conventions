// src/module/order/_query/count-sales.ts
export const countSales = (database: Database, params: {since: Date}) =>
	// [!code error]
	database.$count(orderTable, and(eq(orderTable.status, "paid"), gt(orderTable.total, 0), gte(orderTable.placedAt, params.since)));
