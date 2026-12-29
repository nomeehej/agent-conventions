// src/module/order/_query/save-order-cancellation.ts
import {eq} from "drizzle-orm";

import {orderTable} from "@/database/table/order.table";

import type {Database} from "@/database/database";

interface OrderCancellation {
	id: string;
	canceledAt: Date;
}

// [!code ++]
export const saveOrderCancellation = async (database: Database, cancellation: OrderCancellation) => {
	await database.update(orderTable).set({status: "canceled", canceledAt: cancellation.canceledAt}).where(eq(orderTable.id, cancellation.id));
};
