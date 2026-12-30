// src/module/order/order.route.ts
export const createOrderRoute = (database: Database, mailSender: MailSender) =>
	createApiRouter().openapi(cancelOrderOperation, async (context) => {
		const result = await cancelOrder(database, mailSender, {
			id: context.req.valid("param").id,
			actor: getActor(context),
			now: dayjs().toDate(),
		});
		if (result.status === "no-order") return context.json(buildApiError(result.status), http_status.not_found);
		if (result.status === "not-owner") return context.json(buildApiError(result.status), http_status.forbidden);

		// [!code error]
		return context.body(null, http_status.no_content);
	});
