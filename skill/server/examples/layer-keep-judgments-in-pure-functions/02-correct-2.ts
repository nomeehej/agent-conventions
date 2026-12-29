// src/module/coupon/_function/validate-coupon-redemption.ts
import dayjs from "dayjs";

import type {Coupon} from "@/module/coupon/_type/coupon";

interface CouponRedemptionParams {
	coupon: Coupon;
	total: number;
	now: Date;
}

// [!code ++]
export const validateCouponRedemption = (params: CouponRedemptionParams) => {
	if (params.coupon.redeemedAt !== null) return {status: "already-redeemed"} as const;
	if (dayjs(params.now).isAfter(params.coupon.expiresAt)) return {status: "expired"} as const;
	if (params.total < params.coupon.minimumTotal) return {status: "total-too-small"} as const;

	return {status: "accepted"} as const;
};
