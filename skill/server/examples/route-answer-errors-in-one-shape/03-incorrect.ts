// src/module/order/order.route.ts
export const createOrderRoute = (database: Database, mailSender: MailSender) =>
	createApiRouter().openapi(
		createApiRoute({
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
		}),
		async (context) => {
			const result = await cancelOrder(database, mailSender, {
				id: context.req.valid("param").id,
				actor: getActor(context),
				now: dayjs().toDate(),
			});
			// [!code error]
			if (result.status === "no_order") return context.json(buildApiError(result.status), http_status.not_found);
			if (result.status === "not_owner") return context.json(buildApiError(result.status), http_status.forbidden);

			return context.body(null, http_status.no_content);
		},
	);
