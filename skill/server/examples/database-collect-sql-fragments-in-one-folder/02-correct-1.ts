// src/database/_sql/build-sale-condition.ts
import {and, eq, gt, gte} from "drizzle-orm";

import {orderTable} from "@/database/table/order.table";

// ----------------------------------------------------------------------------------------
// 매출로 세는 주문의 조건
//
// 결제한 주문만 세고, 0원인 견본 주문은 세지 않습니다.
// ----------------------------------------------------------------------------------------
// [!code ++]
export const buildSaleCondition = (since: Date) => and(eq(orderTable.status, "paid"), gt(orderTable.total, 0), gte(orderTable.placedAt, since));
