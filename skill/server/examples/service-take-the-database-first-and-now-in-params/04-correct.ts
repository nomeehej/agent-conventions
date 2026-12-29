// src/module/order/_query/count-recent-orders.ts
import {and, eq, gte} from "drizzle-orm";

import {orderTable} from "@/database/table/order.table";

import type {Database} from "@/database/database";

interface CountRecentOrdersParams {
	owner: string;
	since: Date;
}

export const countRecentOrders = (database: Database, params: CountRecentOrdersParams) =>
	database.$count(
		orderTable,
		// [!code ++]
		and(eq(orderTable.owner, params.owner), gte(orderTable.placedAt, params.since)),
	);
