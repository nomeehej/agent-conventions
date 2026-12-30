// src/module/coupon/coupon.route.ts
const endCouponOperation = createApiRoute({
	method: "delete",
	path: "/coupons/{code}",
	// [!code ++]
	access: "admin",
	request: {params: couponParamSchema},
	responses: {
		[http_status.no_content]: {description: "쿠폰을 끝냄"},
		[http_status.not_found]: {description: "없는 쿠폰", content: {"application/json": {schema: apiErrorSchema}}},
	},
});

export const createCouponRoute = (database: Database) =>
	createApiRouter().openapi(endCouponOperation, async (context) => {
		const result = await endCoupon(database, {code: context.req.valid("param").code, now: dayjs().toDate()});
		if (result.status === "no-coupon") return context.json(buildApiError(result.status), http_status.not_found);

		result.status satisfies "ended";

		return context.body(null, http_status.no_content);
	});
