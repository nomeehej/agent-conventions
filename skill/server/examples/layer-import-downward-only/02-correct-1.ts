// src/module/order/_type/order.ts
import type {orderTable} from "@/database/table/order.table";

// [!code ++]
export type Order = typeof orderTable.$inferSelect;
