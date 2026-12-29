// src/module/coupon/_service/end-coupon.ts
import {saveCouponExpiry} from "@/module/coupon/_query/save-coupon-expiry";

import type {Database} from "@/database/database";

interface EndCouponParams {
	code: string;
	now: Date;
}

// [!code ++]
export const endCoupon = async (database: Database, params: EndCouponParams) => {
	const coupon = await saveCouponExpiry(database, {code: params.code, expiresAt: params.now});

	if (coupon === undefined) return {status: "no-coupon"} as const;

	return {status: "ended"} as const;
};
