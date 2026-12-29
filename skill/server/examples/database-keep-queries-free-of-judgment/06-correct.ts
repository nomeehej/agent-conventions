// src/module/stock/_query/load-stocks.ts
import {asc} from "drizzle-orm";

import {stockTable} from "@/database/table/stock.table";

import type {Database} from "@/database/database";

interface LoadStocksParams {
	sort: "count" | "price";
}

export const loadStocks = (database: Database, params: LoadStocksParams) =>
	// [!code ++]
	database.select().from(stockTable).orderBy(asc(params.sort === "count" ? stockTable.count : stockTable.price));
