// src/module/order/order.route.ts
// [!code error]
const placeOrderOperation = createApiRoute({
	method: "post",
	path: "/orders",
	access: "member",
	tags: ["order"],
	summary: "주문 생성",
	description: "상품을 주문하고 재고를 줄입니다. 주문한 사람에게 접수 메일을 보냅니다.",
	request: {body: {required: true, content: {"application/json": {schema: placeOrderSchema}}}},
	responses: {
		[http_status.created]: {description: "생성한 주문", content: {"application/json": {schema: orderSchema}}},
		[http_status.not_found]: {description: "상품 없음", content: buildErrorContent(["no_product"])},
		[http_status.conflict]: {description: "재고 부족", content: buildErrorContent(["not_enough_stock"])},
	},
});

// [!code error]
const cancelOrderOperation = createApiRoute({
	method: "delete",
	path: "/orders/{id}",
	access: "member",
	tags: ["order"],
	summary: "주문 취소",
	description: "주문을 취소하고 재고를 되돌립니다. 주문한 사람에게 취소 메일을 보냅니다.",
	request: {params: orderParamSchema},
	responses: {
		[http_status.no_content]: {description: "취소 완료"},
		[http_status.forbidden]: {description: "다른 사람의 주문", content: buildErrorContent(["not_owner"])},
		[http_status.not_found]: {description: "주문 없음", content: buildErrorContent(["no_order"])},
		[http_status.conflict]: {description: "취소할 수 없는 주문", content: buildErrorContent(["already_canceled", "already_paid", "too_late"])},
	},
});

export const createOrderRoute = (database: Database, mailSender: MailSender) =>
	createApiRouter()
		.openapi(placeOrderOperation, async (context) => {
			const result = await placeOrder(database, mailSender, {...context.req.valid("json"), actor: getActor(context), now: dayjs().toDate()});
			if (result.status !== "placed") return answerRefusal(context, result);

			return context.json(buildOrderResponse(result.order), http_status.created);
		})
		.openapi(cancelOrderOperation, async (context) => {
			const result = await cancelOrder(database, mailSender, {
				id: context.req.valid("param").id,
				actor: getActor(context),
				now: dayjs().toDate(),
			});
			if (result.status !== "canceled") return answerRefusal(context, result);

			return context.body(null, http_status.no_content);
		});
