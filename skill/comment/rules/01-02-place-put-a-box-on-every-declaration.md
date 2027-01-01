---
layer: brief
checkedBy: `check.mjs`(내보낸 함수와 타입의 상자, `@desc`)
---

# 선언 위의 상자

내보낸 함수, 컴포넌트, 훅, 타입, 스키마와 내보내지 않는 여러 줄 함수 위에 상자를 두고, 내보내지 않는 한 줄 함수와 함수
안의 함수에는 두지 않으며, 내보내지 않는 타입은 이름으로 알 수 없는 필드가 있을 때만 둡니다.
함수에는 `@desc`를, 타입에는 적을 내용이 있는 필드마다 한 줄을 적되 필드에 `description`이 있는 스키마는 필드 줄을
빼고, 적을 필드가 없는 타입은 `@desc`에 쓰는 곳을 적습니다.
서버의 service와 쿼리는 잠금의 차례, 트랜잭션, 커밋 후의 호출을 `@caution`에 적고, 하는 일을 바꾼 선언은 상자도 함께
고칩니다.

영어 이름만으로는 한국어로 읽는 사람이 하는 일을 바로 알 수 없기 때문입니다.

## 구성

| 선언 | 제목 | 내용 |
| --- | --- | --- |
| 함수, 컴포넌트, 훅, service, 쿼리 | 선언의 이름을 옮긴 명사 | 하는 일을 `@desc` 한 줄로 적습니다 |
| 타입, 프롭스, 스키마 | 무엇의 타입인지를 적은 명사 | 필드마다 한 줄을 적습니다 |

## 판단 기준

| 선언 | 상자 |
| --- | --- |
| 내보낸 함수, 컴포넌트, 훅, 타입, 스키마 | 둡니다 |
| 내보내지 않는 여러 줄 함수 | 둡니다 |
| 오버로드 | 첫 번째 시그니처 위에 하나를 둡니다 |
| 내보내지 않는 한 줄 함수 | 두지 않습니다 |
| 내보내지 않는 타입 | 이름으로 알 수 없는 필드가 있는 경우에 둡니다 |
| 함수 안에서 선언한 함수 | 두지 않습니다. 컴포넌트와 훅의 핸들러는 묶음의 상자에 적습니다 |

## 유의 사항

- 필드의 이름을 옮긴 말밖에 적을 내용이 없으면 그 필드의 줄은 적지 않습니다.
- API 문서로 나가는 스키마처럼 필드마다 `description`이 있으면 상자에 필드의 줄을 적지 않습니다.
  같은 설명을 두 곳에 적으면 한쪽만 고치게 되기 때문입니다.
- 적을 필드가 하나도 없는 타입은 `@desc`에 쓰는 곳을 적습니다.
- 서버의 service와 쿼리는 잠금의 차례, 트랜잭션, 커밋 후의 호출을 `@caution`으로 적습니다.
  긴 service는 그 코드가 있는 구획의 상자에 적습니다. 1.5가 정합니다.
- 선언이 하는 일을 바꾸면 상자도 같은 변경에서 고칩니다.

**Incorrect 1 (내보낸 함수에 상자가 없어 이름과 본문을 함께 읽어야 합니다):**

```ts
export const getStatusLabel = (row: OrderRow): StatusLabel => {
	if (row.isCancelled) return "취소";
	if (row.isDueSoon) return "임박";

	return "진행";
};
```

**Correct 1 (제목과 `@desc`로 하는 일을 적습니다):**

```ts
// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문의 상태 문구 선택
//
// @desc        주문의 취소 여부와 마감일에 따라 목록에 표시되는 문구를 반환합니다.
// @constraint  취소된 주문은 마감이 임박한 경우에도 취소로 표시됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const getStatusLabel = (row: OrderRow): StatusLabel => {
	if (row.isCancelled) return "취소";
	if (row.isDueSoon) return "임박";

	return "진행";
};
```

**Incorrect 2 (값이 없는 경우와 호출 뒤의 동작을 알 수 없습니다):**

```ts
export interface ProductPickerProps {
	categoryId?: string;
	excludedIds: readonly string[];
	onPick: (productId: string) => void;
}
```

**Correct 2 (프롭스마다 한 줄을 적습니다):**

```ts
// -----------------------------------------------------------------------------------------------------------------------------------------
// ProductPicker 컴포넌트의 프롭스
//
// categoryId   상품을 조회할 분류의 ID입니다. 값이 없는 경우, 전체 분류에서 조회됩니다.
// excludedIds  목록에서 제외되는 상품의 ID입니다. 이미 주문에 포함된 상품에 사용됩니다.
// onPick       선택된 상품의 ID와 함께 호출됩니다. 여러 상품을 이어서 선택할 수 있도록 목록은 닫히지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface ProductPickerProps {
	categoryId?: string;
	excludedIds: readonly string[];
	onPick: (productId: string) => void;
}
```

**Correct (service의 상자에 잠금의 이유를 `@caution`으로 적습니다):**

```ts
// src/module/coupon/_service/redeem-coupon.ts
import {validateCouponRedemption} from "@/module/coupon/_function/validate-coupon-redemption";
import {lockCoupon} from "@/module/coupon/_query/lock-coupon";
import {saveCouponRedemption} from "@/module/coupon/_query/save-coupon-redemption";

import type {Database} from "@/database/database";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 쿠폰 사용의 입력
//
// total  쿠폰이 적용되기 전의 주문 금액입니다.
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
// @desc     쿠폰의 만료 여부와 최소 주문 금액을 확인하여 사용 처리하며, 할인 금액을 반환합니다.
// @caution  쿠폰을 잠그지 않고 조회하면, 동시에 전달된 두 요청에서 같은 쿠폰이 사용됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

**Correct (훅은 함수와 같은 상자를 씁니다):**

```ts
// -----------------------------------------------------------------------------------------------------------------------------------------
// 페이지 이탈 경고 훅
//
// @desc     저장하지 않은 변경이 있는 경우, 브라우저 탭이 닫히기 전에 확인 창을 표시합니다.
// @caution  앱 안에서 페이지를 이동하는 경우에는 확인 창이 표시되지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const useLeaveWarning = (hasUnsavedChange: boolean) => {
	useEffect(function warnBeforeUnload() {
		if (!hasUnsavedChange) return;

		const handleBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
		window.addEventListener("beforeunload", handleBeforeUnload);

		return () => window.removeEventListener("beforeunload", handleBeforeUnload);
	}, [hasUnsavedChange]);
};
```

**Correct (내보내지 않는 한 줄 함수에는 상자를 두지 않습니다):**

```ts
const isUnpaid = (order: Order) => order.status === "pending";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 결제 대기 주문 선택
//
// @desc  결제 대기 상태의 주문만 주문 시각의 내림차순으로 정렬하여 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const filterUnpaidOrders = (orders: readonly Order[]) => orderBy(orders.filter(isUnpaid), ["orderedAt"], ["desc"]);
```
