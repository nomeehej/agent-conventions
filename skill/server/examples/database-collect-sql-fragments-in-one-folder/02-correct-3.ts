// src/module/order/_query/count-sales.ts
import {buildSaleCondition} from "@/database/_sql/build-sale-condition";
import {orderTable} from "@/database/table/order.table";

import type {Database} from "@/database/database";

interface CountSalesParams {
	since: Date;
}

export const countSales = (database: Database, params: CountSalesParams) =>
	// [!code ++]
	database.$count(orderTable, buildSaleCondition(params.since));
