// src/module/order/order.route.ts
export const createOrderRoute = (database: Database, mailSender: MailSender) =>
	createApiRouter().openapi(placeOrderOperation, async (context) => {
		// [!code ++]
		const result = await placeOrder(database, mailSender, {
			...context.req.valid("json"),
			actor: getActor(context),
			now: dayjs().toDate(),
		});
		if (result.status === "no-product") return context.json(buildApiError(result.status), http_status.not_found);
		if (result.status === "not-enough-stock") return context.json(buildApiError(result.status), http_status.conflict);

		return context.json(buildOrderResponse(result.order), http_status.created);
	});
