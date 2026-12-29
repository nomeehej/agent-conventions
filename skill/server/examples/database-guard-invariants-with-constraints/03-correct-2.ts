// src/database/table/order.table.ts
import {sql} from "drizzle-orm";
import {check, integer, pgTable, text, timestamp} from "drizzle-orm/pg-core";

import {stockTable} from "@/database/table/stock.table";
import {userTable} from "@/database/table/user.table";

export const orderTable = pgTable(
	"order",
	{
		id: text("id").primaryKey(),
		owner: text("owner")
			.notNull()
			.references(() => userTable.id),
		productId: text("product_id")
			.notNull()
			// [!code ++]
			.references(() => stockTable.productId),
		quantity: integer("quantity").notNull(),
		total: integer("total").notNull(),
		status: text("status", {enum: ["placed", "paid", "canceled"]}).notNull(),
		placedAt: timestamp("placed_at", {withTimezone: true}).notNull(),
		canceledAt: timestamp("canceled_at", {withTimezone: true}),
		receiptKey: text("receipt_key"),
	},
	(table) => [
		check("order_quantity_positive", sql`${table.quantity} > 0`),
		check("order_total_not_negative", sql`${table.total} >= 0`),
		check("order_status_known", sql`${table.status} in ('placed', 'paid', 'canceled')`),
	],
);
