// src/module/stock/_query/save-stock-change.ts
import {and, eq, sql} from "drizzle-orm";

import {stockTable} from "@/database/table/stock.table";

import type {Database} from "@/database/database";

interface StockChange {
	productId: string;
	change: number;
}

// [!code ++]
export const saveStockChange = async (database: Database, params: StockChange) => {
	const count = sql<number>`${stockTable.count} + ${params.change}`;
	const stocks = await database
		.update(stockTable)
		.set({count})
		.where(and(eq(stockTable.productId, params.productId), sql`${count} >= 0`))
		.returning();

	// 뺀 결과가 0보다 작으면 바꾼 행이 없어 undefined입니다.
	return stocks.at(0);
};
