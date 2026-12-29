// src/module/order/_query/count-recent-orders.ts
export const countRecentOrders = (database: Database, owner: string) =>
	database.$count(
		orderTable,
		// [!code error]
		and(eq(orderTable.owner, owner), sql`${orderTable.placedAt} >= now() - interval '1 day'`),
	);
