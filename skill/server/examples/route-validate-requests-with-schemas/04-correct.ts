// src/module/order/order.route.ts
const placeOrderOperation = createApiRoute({
	method: "post",
	path: "/orders",
	access: "member",
	// [!code ++]
	request: {body: {required: true, content: {"application/json": {schema: placeOrderSchema}}}},
	responses: {
		[http_status.created]: {description: "만든 주문", content: {"application/json": {schema: orderSchema}}},
		[http_status.not_found]: {description: "없는 상품", content: {"application/json": {schema: apiErrorSchema}}},
		[http_status.conflict]: {description: "재고 부족", content: {"application/json": {schema: apiErrorSchema}}},
	},
});
