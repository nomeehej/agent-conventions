// src/module/stock/_query/remove-restock-alerts.ts
import {eq} from "drizzle-orm";

import {restockAlertTable} from "@/database/table/restock-alert.table";

import type {Database} from "@/database/database";

// [!code ++]
export const removeRestockAlerts = async (database: Database, productId: string) => {
	await database.delete(restockAlertTable).where(eq(restockAlertTable.productId, productId));
};
