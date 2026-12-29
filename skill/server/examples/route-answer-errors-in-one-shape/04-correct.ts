// src/module/order/order.route.ts
export const createOrderRoute = (database: Database, mailSender: MailSender) =>
	createApiRouter().openapi(cancelOrderOperation, async (context) => {
		const result = await cancelOrder(database, mailSender, {
			id: context.req.valid("param").id,
			actor: getActor(context),
			now: dayjs().toDate(),
		});

		if (result.status === "no-order") return context.json(toApiError(result.status), http_status.not_found);
		if (result.status === "not-owner") return context.json(toApiError(result.status), http_status.forbidden);
		if (result.status === "already-canceled") return context.json(toApiError(result.status), http_status.conflict);
		if (result.status === "already-paid") return context.json(toApiError(result.status), http_status.conflict);
		if (result.status === "too-late") return context.json(toApiError(result.status), http_status.conflict);

		// 거절을 하나라도 옮기지 않으면 이 줄에서 컴파일이 멈춥니다.
		// [!code ++]
		result.status satisfies "canceled";

		return context.body(null, http_status.no_content);
	});
