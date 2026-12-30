// src/module/coupon/coupon.route.ts
// [!code error]
const database = createDatabase(env_database_url);

export const couponRoute = createApiRouter().openapi(endCouponOperation, async (context) => {
	const result = await endCoupon(database, {code: context.req.valid("param").code, now: dayjs().toDate()});
	if (result.status === "no-coupon") return context.json(buildApiError(result.status), http_status.not_found);

	result.status satisfies "ended";

	return context.body(null, http_status.no_content);
});
