// src/module/order/order.route.ts
export const createOrderRoute = (database: Database) =>
	createApiRouter().openapi(
		createApiRoute({
			method: "post",
			path: "/orders/{id}/payment",
			access: "member",
			tags: ["order"],
			summary: "주문 결제",
			description: [
				"주문을 결제하고 상태를 결제 완료로 바꿉니다. 결제한 금액의 1%를 포인트로 적립합니다.",
				"",
				"`couponCode`와 `pointAmount`는 함께 지정할 수 없습니다.",
			].join("\n"),
			request: {params: orderParamSchema, body: {required: true, content: {"application/json": {schema: payOrderSchema}}}},
			responses: {
				[http_status.no_content]: {description: "결제 완료"},
				[http_status.forbidden]: {description: "다른 사람의 주문", content: buildErrorContent(["not_owner"])},
				[http_status.not_found]: {description: "주문 없음", content: buildErrorContent(["no_order"])},
				// [!code error]
				[http_status.conflict]: {
					description: "이미 취소한 주문이거나, 이미 결제가 끝난 주문이라서 결제할 수 없음",
					content: {"application/json": {schema: apiErrorSchema}},
				},
			},
		}),
		async (context) => {
			const result = await payOrder(database, {
				...context.req.valid("json"),
				id: context.req.valid("param").id,
				actor: getActor(context),
				now: dayjs().toDate(),
			});
			if (result.status !== "paid") return answerRefusal(context, result);

			return context.body(null, http_status.no_content);
		},
	);
