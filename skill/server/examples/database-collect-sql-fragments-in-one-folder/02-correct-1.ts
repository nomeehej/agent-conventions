// src/database/_sql/build-sale-condition.ts
import {and, eq, gt, gte} from "drizzle-orm";

import {orderTable} from "@/database/table/order.table";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 매출 조건 생성
//
// @desc        기준 시각 이후에 접수된 주문 중 결제된 주문을 찾는 조건을 반환합니다.
// @constraint  0원인 주문은 견본이므로, 매출에 포함하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
// [!code ++]
export const buildSaleCondition = (since: Date) => and(eq(orderTable.status, "paid"), gt(orderTable.total, 0), gte(orderTable.placedAt, since));
