// src/module/order/_query/save-order.ts
import {orderTable} from "@/database/table/order.table";

import type {Database} from "@/database/database";
import type {Order} from "@/module/order/_type/order";

export const saveOrder = async (database: Database, order: Order) => {
	// [!code ++]
	await database.insert(orderTable).values(order);
};
