// src/database/table/restock-alert.table.ts
import {pgTable, primaryKey, text, timestamp} from "drizzle-orm/pg-core";

import {stockTable} from "@/database/table/stock.table";
import {userTable} from "@/database/table/user.table";

export const restockAlertTable = pgTable(
	"restock_alert",
	{
		productId: text("product_id")
			.notNull()
			.references(() => stockTable.productId),
		userId: text("user_id")
			.notNull()
			.references(() => userTable.id),
		requestedAt: timestamp("requested_at", {withTimezone: true}).notNull(),
	},
	// [!code ++]
	(table) => [primaryKey({columns: [table.productId, table.userId]})],
);
