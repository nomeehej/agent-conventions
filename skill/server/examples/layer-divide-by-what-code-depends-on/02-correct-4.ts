// src/module/order/_query/lock-order.ts
import {eq} from "drizzle-orm";

import {orderTable} from "@/database/table/order.table";

import type {Transaction} from "@/database/database";

// [!code ++]
export const lockOrder = async (transaction: Transaction, id: string) => {
	const orders = await transaction.select().from(orderTable).where(eq(orderTable.id, id)).for("no key update");

	return orders.at(0);
};
