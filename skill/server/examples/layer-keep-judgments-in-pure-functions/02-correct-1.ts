// src/module/coupon/_service/redeem-coupon.ts
import {validateCouponRedemption} from "@/module/coupon/_function/validate-coupon-redemption";
import {lockCoupon} from "@/module/coupon/_query/lock-coupon";
import {saveCouponRedemption} from "@/module/coupon/_query/save-coupon-redemption";

import type {Database} from "@/database/database";

interface RedeemCouponParams {
	code: string;
	total: number;
	now: Date;
}

export const redeemCoupon = (database: Database, params: RedeemCouponParams) =>
	database.transaction(async (transaction) => {
		const coupon = await lockCoupon(transaction, params.code);

		if (coupon === undefined) return {status: "no-coupon"} as const;

		// [!code ++]
		const validation = validateCouponRedemption({coupon, total: params.total, now: params.now});

		if (validation.status !== "accepted") return validation;

		await saveCouponRedemption(transaction, {code: coupon.code, redeemedAt: params.now});

		return {status: "redeemed", discount: coupon.discount} as const;
	});
