// src/module/inquiry/inquiry.route.ts
export const createInquiryRoute = (database: Database) =>
	createApiRouter().openapi(
		createApiRoute({
			method: "post",
			path: "/inquiries",
			access: "member",
			tags: ["inquiry"],
			summary: "문의 전송",
			description: "문의 대화에 글을 추가합니다.",
			request: {body: {required: true, content: {"application/json": {schema: sendInquirySchema}}}},
			responses: {
				[http_status.no_content]: {description: "전송 완료"},
				[http_status.bad_request]: {description: "고객 누락", content: buildErrorContent(["customer_needed"])},
				[http_status.forbidden]: {description: "지정할 수 없는 고객", content: buildErrorContent(["customer_by_admin_only"])},
			},
		}),
		async (context) => {
			const body = context.req.valid("json");
			const actor = getActor(context);
			// [!code error]
			if (actor.role === "admin" && body.customerId === undefined) return answerRefusal(context, {status: "customer_needed"});
			// [!code error]
			if (actor.role === "member" && body.customerId !== undefined) return answerRefusal(context, {status: "customer_by_admin_only"});

			await sendInquiry(database, {...body, actor, now: dayjs().toDate()});

			return context.body(null, http_status.no_content);
		},
	);
