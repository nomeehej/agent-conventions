// src/module/order/order.route.ts
export const createOrderRoute = (database: Database, mailSender: MailSender) =>
	createApiRouter().openapi(
		createApiRoute({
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
		}),
		async (context) => {
			const actor = getActor(context);
			const result = await placeOrder(database, {...context.req.valid("json"), actor, now: dayjs().toDate()});
			if (result.status !== "placed") return answerRefusal(context, result);

			// [!code error]
			await sendOrderMail(mailSender, {to: actor.email, template: "order-placed"});

			return context.json(buildOrderResponse(result.order), http_status.created);
		},
	);
