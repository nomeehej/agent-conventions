// src/module/coupon/coupon.route.ts
// [!code error]
const database = createDatabase(env_database_url);

export const couponRoute = createApiRouter().openapi(
	createApiRoute({
		method: "delete",
		path: "/coupons/{code}",
		access: "admin",
		tags: ["coupon"],
		summary: "쿠폰 종료",
		description: "쿠폰의 기한을 지금으로 바꿉니다. 종료한 쿠폰은 주문에 사용할 수 없습니다.",
		request: {params: couponParamSchema},
		responses: {
			[http_status.no_content]: {description: "종료 완료"},
			[http_status.not_found]: {description: "쿠폰 없음", content: buildErrorContent(["no_coupon"])},
		},
	}),
	async (context) => {
		const result = await endCoupon(database, {code: context.req.valid("param").code, now: dayjs().toDate()});
		if (result.status !== "ended") return answerRefusal(context, result);

		return context.body(null, http_status.no_content);
	},
);
