// src/database/table/stock.table.ts
import {sql} from "drizzle-orm";
import {check, integer, pgTable, text} from "drizzle-orm/pg-core";

export const stockTable = pgTable(
	"stock",
	{
		productId: text("product_id").primaryKey(),
		price: integer("price").notNull(),
		count: integer("count").notNull(),
	},
	// [!code ++]
	(table) => [check("stock_price_not_negative", sql`${table.price} >= 0`), check("stock_count_not_negative", sql`${table.count} >= 0`)],
);
