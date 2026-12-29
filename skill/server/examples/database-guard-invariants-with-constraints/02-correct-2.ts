// src/module/stock/_query/save-restock-alert.ts
import {restockAlertTable} from "@/database/table/restock-alert.table";

import type {Database} from "@/database/database";

export const saveRestockAlert = async (database: Database, alert: typeof restockAlertTable.$inferInsert) => {
	// [!code ++]
	const alerts = await database
		.insert(restockAlertTable)
		.values(alert)
		.onConflictDoNothing({target: [restockAlertTable.productId, restockAlertTable.userId]})
		.returning();

	// 이미 신청한 사람이면 넣은 행이 없어 undefined입니다.
	return alerts.at(0);
};
