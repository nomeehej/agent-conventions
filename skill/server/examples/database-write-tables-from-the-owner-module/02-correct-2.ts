// src/module/stock/_query/save-stock-change.ts
import {and, eq, sql} from "drizzle-orm";

import {stockTable} from "@/database/table/stock.table";

import type {Database} from "@/database/database";

interface StockChange {
	productId: string;
	change: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 재고 변동 저장
//
// @desc  재고의 수량을 변동량만큼 변경하며, 변경된 행을 반환합니다. 수량이 0보다 작아지는 경우, undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
// [!code ++]
export const saveStockChange = async (database: Database, params: StockChange) => {
	const count = sql<number>`${stockTable.count} + ${params.change}`;
	const stocks = await database
		.update(stockTable)
		.set({count})
		.where(and(eq(stockTable.productId, params.productId), sql`${count} >= 0`))
		.returning();

	return stocks.at(0);
};
