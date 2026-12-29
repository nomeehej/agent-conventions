// src/module/coupon/_service/end-coupon.ts
export const endCoupon = async (database: Database, params: EndCouponParams) => {
	// [!code ++]
	const coupon = await saveCouponExpiry(database, {code: params.code, expiresAt: params.now});

	if (coupon === undefined) return {status: "no-coupon"} as const;

	return {status: "ended"} as const;
};
