// src/module/stock/_query/save-restock-alert.ts
import {restockAlertTable} from "@/database/table/restock-alert.table";

import type {Database} from "@/database/database";

// ----------------------------------------------------------------------------------------
// 재입고 알림 신청 저장
//
// 신청을 넣고 넣은 행을 돌려줍니다.
// 같은 사람이 같은 상품을 이미 신청했으면 넣지 않고 undefined를 돌려줍니다.
// ----------------------------------------------------------------------------------------
export const saveRestockAlert = async (database: Database, alert: typeof restockAlertTable.$inferInsert) => {
	// [!code ++]
	const alerts = await database
		.insert(restockAlertTable)
		.values(alert)
		.onConflictDoNothing({target: [restockAlertTable.productId, restockAlertTable.userId]})
		.returning();

	return alerts.at(0);
};
