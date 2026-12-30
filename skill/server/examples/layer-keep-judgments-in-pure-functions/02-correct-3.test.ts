// src/module/coupon/_function/validate-coupon-redemption.test.ts
import dayjs from "dayjs";
import {expect, test} from "vitest";

import {validateCouponRedemption} from "@/module/coupon/_function/validate-coupon-redemption";

const coupon = {
	code: "WELCOME",
	discount: 3000,
	minimumTotal: 20_000,
	expiresAt: dayjs("2026-06-30T15:00:00Z").toDate(),
	redeemedAt: null,
};

// [!code ++]
test.each([
	{name: "기한 시각", now: "2026-06-30T15:00:00Z", total: 20_000, status: "accepted"},
	{name: "기한 1초 뒤", now: "2026-06-30T15:00:01Z", total: 20_000, status: "expired"},
	{name: "최소 금액보다 1원 적음", now: "2026-06-30T15:00:00Z", total: 19_999, status: "total_too_small"},
])("$name: $status", (input) => {
	const validation = validateCouponRedemption({coupon, total: input.total, now: dayjs(input.now).toDate()});

	expect(validation.status).toBe(input.status);
});
