// src/module/order/_service/read-order.ts
// [!code error]
import type {Context} from "hono";

export const readOrder = async (database: Database, context: Context) => {
	const order = await findOrder(database, context.req.param("id"));

	return order === undefined ? context.json({code: "no-order"}, http_status.not_found) : context.json(order);
};
