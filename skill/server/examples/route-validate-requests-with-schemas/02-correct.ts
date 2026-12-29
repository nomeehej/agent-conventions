// src/module/order/order.schema.ts
import {z} from "@hono/zod-openapi";

import {order_quantity_max} from "@/module/order/_constant/order";
import {product_id_length_max} from "@/module/stock/_constant/stock";

// [!code ++]
export const placeOrderSchema = z.object({
	productId: z.string().min(1).max(product_id_length_max),
	// [!code ++]
	quantity: z.number().int().min(1).max(order_quantity_max),
});
