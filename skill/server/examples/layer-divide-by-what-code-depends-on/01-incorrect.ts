// src/module/order/order.route.ts
export const createOrderRoute = (database: Database, mailSender: MailSender) =>
	createApiRouter().openapi(cancelOrderOperation, async (context) => {
		const actor = getActor(context);
		const now = dayjs().toDate();

		// [!code error]
		const status = await database.transaction(async (transaction) => {
			const rows = await transaction.select().from(orderTable).where(eq(orderTable.id, context.req.valid("param").id)).for("no key update");
			const order = rows.at(0);
			if (order === undefined) return http_status.not_found;
			if (order.owner !== actor.id) return http_status.forbidden;
			if (order.status === "canceled") return http_status.conflict;
			if (order.status === "paid" || dayjs(now).isAfter(dayjs(order.placedAt).add(order_cancel_limit_hours, "hour"))) {
				return http_status.conflict;
			}

			await transaction.update(orderTable).set({status: "canceled", canceledAt: now}).where(eq(orderTable.id, order.id));
			await transaction.update(stockTable).set({count: sql`${stockTable.count} + ${order.quantity}`}).where(eq(stockTable.productId, order.productId));

			return http_status.no_content;
		});
		if (status !== http_status.no_content) return context.json(buildApiError("not-canceled"), status);

		await mailSender.send({to: actor.email, template: "order-canceled"});

		return context.body(null, status);
	});
