// src/module/stock/_query/lock-stocks.ts
import {asc, inArray} from "drizzle-orm";

import {stockTable} from "@/database/table/stock.table";

import type {Transaction} from "@/database/database";

export const lockStocks = (transaction: Transaction, productIds: string[]) =>
	// [!code ++]
	transaction.select().from(stockTable).where(inArray(stockTable.productId, productIds)).orderBy(asc(stockTable.productId)).for("no key update");
