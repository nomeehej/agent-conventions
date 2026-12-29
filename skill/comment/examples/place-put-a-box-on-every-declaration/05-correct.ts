// src/module/coupon/_service/redeem-coupon.ts
import {validateCouponRedemption} from "@/module/coupon/_function/validate-coupon-redemption";
import {lockCoupon} from "@/module/coupon/_query/lock-coupon";
import {saveCouponRedemption} from "@/module/coupon/_query/save-coupon-redemption";

import type {Database} from "@/database/database";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 쿠폰 사용의 입력
//
// [!code ++]
// total  쿠폰이 적용되기 전의 주문 금액입니다.
// [!code ++]
// now    쿠폰의 만료 여부를 판단하는 기준 시각입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface RedeemCouponParams {
	code: string;
	total: number;
	now: Date;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 쿠폰 사용
//
// [!code ++]
// @desc     쿠폰의 만료 여부와 최소 주문 금액을 확인하여 사용 처리하며, 할인 금액을 반환합니다.
// [!code ++]
// @caution  쿠폰을 잠그지 않고 조회하면, 동시에 전달된 두 요청에서 같은 쿠폰이 사용됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const redeemCoupon = (database: Database, params: RedeemCouponParams) =>
	database.transaction(async (transaction) => {
		const coupon = await lockCoupon(transaction, params.code);
		if (coupon === undefined) return {status: "no-coupon"} as const;

		const validation = validateCouponRedemption({coupon, total: params.total, now: params.now});
		if (validation.status !== "accepted") return validation;

		await saveCouponRedemption(transaction, {code: coupon.code, redeemedAt: params.now});

		return {status: "redeemed", discount: coupon.discount} as const;
	});
