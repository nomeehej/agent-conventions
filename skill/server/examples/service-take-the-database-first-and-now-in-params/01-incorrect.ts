// src/module/coupon/_service/end-coupon.ts
export const endCoupon = async (code: string, database: Database) => {
	// [!code error]
	const coupon = await saveCouponExpiry(database, {code, expiresAt: dayjs().toDate()});

	if (coupon === undefined) return {status: "no-coupon"} as const;

	return {status: "ended"} as const;
};
