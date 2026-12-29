// src/module/order/_query/load-product-sales.ts
import {count, sum} from "drizzle-orm";

import {buildSaleCondition} from "@/database/_sql/build-sale-condition";
import {orderTable} from "@/database/table/order.table";

import type {Database} from "@/database/database";

interface LoadProductSalesParams {
	since: Date;
}

export const loadProductSales = (database: Database, params: LoadProductSalesParams) =>
	database
		.select({productId: orderTable.productId, count: count(), total: sum(orderTable.total)})
		.from(orderTable)
		// [!code ++]
		.where(buildSaleCondition(params.since))
		.groupBy(orderTable.productId);
