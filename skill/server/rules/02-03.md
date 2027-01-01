---
layer: brief
---

# 순수 함수에 모으는 업무의 판단

되는지와 무엇을 쓸지는 `_function`의 순수 함수가 `now`까지 인자로 받아 정하며, DB, 로그, 시계, 난수, 환경 값을 쓰지
않습니다.
service에는 행 없음, 받은 `status`, 값 하나가 정해진 값이나 요청한 사람과 같은지의 비교 하나만 남기고, 크기 비교와 그
밖의 판단, 계산은 부르는 곳이 하나여도 옮깁니다.

service에 남은 판단은 DB를 띄워야 시험할 수 있어서 경계값이 빠집니다.

## 판단 기준

| service 안의 분기 | 자리 |
| --- | --- |
| 행이 없음(`undefined`) | service에 둡니다 |
| 값 하나를 정해진 값이나 요청한 사람과 비교함 | 하나뿐이면 service에 둡니다. 둘째 비교가 생기면 함께 function으로 옮깁니다 |
| 시각이나 금액의 크기를 비교함 | function으로 옮깁니다 |
| 두 필드 이상을 비교함 | function으로 옮깁니다 |
| 받은 `status`로 갈림 | service에 둡니다. 판단은 이미 끝났습니다 |

부르는 service가 하나여도 옮깁니다.
층이 다르면 자기 파일을 가집니다(2.1).

## 순수 함수의 조건

| 조건 | 기준 |
| --- | --- |
| 입력 | 판단에 드는 값을 모두 매개변수로 받습니다. 시각도 `now`로 받습니다 |
| 결과 | 되면 `{status: "accepted"}`에 쓸 값을 더하고, 안 되면 까닭을 이름 붙인 `status`를 돌려줍니다. 까닭이 하나뿐이면 `can…`으로 참과 거짓만 돌려줘도 됩니다 |
| 부수효과 | DB, 파일, 네트워크, 로그, 시계, 난수, 환경 값을 쓰지 않습니다 |

저장할 값의 계산도 판단과 함께 옮깁니다. 바꾼 수량에 맞춘 금액이 그 예입니다.

**Incorrect 1 (기한과 최소 금액의 판단이 service에 있어서 DB 없이는 시험하지 못합니다):**

```ts
// src/module/coupon/_service/redeem-coupon.ts
export const redeemCoupon = (database: Database, params: RedeemCouponParams) =>
	database.transaction(async (transaction) => {
		const coupon = await lockCoupon(transaction, params.code);
		if (coupon === undefined) return {status: "no_coupon"} as const;
		if (coupon.redeemedAt !== null) return {status: "already_redeemed"} as const;
		if (dayjs(params.now).isAfter(coupon.expiresAt)) return {status: "expired"} as const;
		if (params.total < coupon.minimumTotal) return {status: "total_too_small"} as const;

		await saveCouponRedemption(transaction, {code: coupon.code, redeemedAt: params.now});

		return {status: "redeemed", discount: coupon.discount} as const;
	});
```

**Correct 1 (판단을 function으로 옮기고 경계값을 표 하나로 시험합니다):**

```ts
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
		if (coupon === undefined) return {status: "no_coupon"} as const;

		const validation = validateCouponRedemption({coupon, total: params.total, now: params.now});
		if (validation.status !== "accepted") return validation;

		await saveCouponRedemption(transaction, {code: coupon.code, redeemedAt: params.now});

		return {status: "redeemed", discount: coupon.discount} as const;
	});
```

```ts
// src/module/coupon/_function/validate-coupon-redemption.ts
import dayjs from "dayjs";

import type {Coupon} from "@/module/coupon/_type/coupon";

interface CouponRedemptionParams {
	coupon: Coupon;
	total: number;
	now: Date;
}

export const validateCouponRedemption = (params: CouponRedemptionParams) => {
	if (params.coupon.redeemedAt !== null) return {status: "already_redeemed"} as const;
	if (dayjs(params.now).isAfter(params.coupon.expiresAt)) return {status: "expired"} as const;
	if (params.total < params.coupon.minimumTotal) return {status: "total_too_small"} as const;

	return {status: "accepted"} as const;
};
```

```ts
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

test.each([
	{name: "기한 시각", now: "2026-06-30T15:00:00Z", total: 20_000, status: "accepted"},
	{name: "기한 1초 뒤", now: "2026-06-30T15:00:01Z", total: 20_000, status: "expired"},
	{name: "최소 금액보다 1원 적음", now: "2026-06-30T15:00:00Z", total: 19_999, status: "total_too_small"},
])("$name: $status", (input) => {
	const validation = validateCouponRedemption({coupon, total: input.total, now: dayjs(input.now).toDate()});

	expect(validation.status).toBe(input.status);
});
```
