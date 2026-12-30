// src/module/order/order.route.ts
export const createOrderRoute = (database: Database, mailSender: MailSender) =>
	createApiRouter().openapi(placeOrderOperation, async (context) => {
		const actor = getActor(context);
		const result = await placeOrder(database, {...context.req.valid("json"), actor, now: dayjs().toDate()});
		if (result.status === "no-product") return context.json(buildApiError(result.status), http_status.not_found);
		if (result.status === "not-enough-stock") return context.json(buildApiError(result.status), http_status.conflict);

		// [!code error]
		await sendOrderMail(mailSender, {to: actor.email, template: "order-placed"});

		return context.json(buildOrderResponse(result.order), http_status.created);
	});
