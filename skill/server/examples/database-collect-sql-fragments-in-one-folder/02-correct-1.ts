// src/database/_sql/build-sale-condition.ts
import {and, eq, gt, gte} from "drizzle-orm";

import {orderTable} from "@/database/table/order.table";

// 0원인 주문은 견본이라 매출로 세지 않습니다.
// [!code ++]
export const buildSaleCondition = (since: Date) => and(eq(orderTable.status, "paid"), gt(orderTable.total, 0), gte(orderTable.placedAt, since));
