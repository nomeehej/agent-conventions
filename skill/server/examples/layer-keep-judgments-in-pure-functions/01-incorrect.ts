// src/module/coupon/_service/redeem-coupon.ts
export const redeemCoupon = (database: Database, params: RedeemCouponParams) =>
	database.transaction(async (transaction) => {
		const coupon = await lockCoupon(transaction, params.code);

		if (coupon === undefined) return {status: "no-coupon"} as const;
		// [!code error]
		if (coupon.redeemedAt !== null) return {status: "already-redeemed"} as const;
		// [!code error]
		if (dayjs(params.now).isAfter(coupon.expiresAt)) return {status: "expired"} as const;
		// [!code error]
		if (params.total < coupon.minimumTotal) return {status: "total-too-small"} as const;

		await saveCouponRedemption(transaction, {code: coupon.code, redeemedAt: params.now});

		return {status: "redeemed", discount: coupon.discount} as const;
	});
