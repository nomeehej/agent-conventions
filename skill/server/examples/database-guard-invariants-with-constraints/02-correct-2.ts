// src/module/stock/_query/save-restock-alert.ts
import {restockAlertTable} from "@/database/table/restock-alert.table";

import type {Database} from "@/database/database";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 재입고 알림 신청 저장
//
// @desc  재입고 알림의 신청을 저장하며, 저장된 행을 반환합니다. 이미 신청한 경우, undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const saveRestockAlert = async (database: Database, alert: typeof restockAlertTable.$inferInsert) => {
	// [!code ++]
	const alerts = await database
		.insert(restockAlertTable)
		.values(alert)
		.onConflictDoNothing({target: [restockAlertTable.productId, restockAlertTable.userId]})
		.returning();

	return alerts.at(0);
};
