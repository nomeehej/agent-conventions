// src/module/stock/_query/save-stock-change.ts
import {and, eq, sql} from "drizzle-orm";

import {stockTable} from "@/database/table/stock.table";

import type {Database} from "@/database/database";

interface StockChange {
	productId: string;
	change: number;
}

// ----------------------------------------------------------------------------------------
// 재고 수량 변경
//
// 재고를 더하거나 빼고 바뀐 행을 돌려줍니다.
// 뺀 결과가 0보다 작아지면 아무것도 바꾸지 않고 undefined를 돌려줍니다.
// ----------------------------------------------------------------------------------------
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
