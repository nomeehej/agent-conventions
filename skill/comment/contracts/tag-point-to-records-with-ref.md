# Point to Records With @ref

**Impact: MEDIUM (설명이 기록과 코드로 나뉘어 어긋나지 않습니다)**

기록에 있는 설명은 다시 적지 않고 ID를 `@ref`에 적습니다.
같은 설명을 두 곳에 두면 기록만 바뀌었을 때 주석이 틀린 내용으로 남기 때문입니다.

| 내용 | 적는 곳 |
| --- | --- |
| 정한 이유, 검토한 다른 안, 정한 사람과 날짜 | 기록에만 둡니다 |
| 코드가 지금 따르는 조건 | `@constraint`에 한 문장으로 적습니다. 코드로 알 수 있으면 적지 않습니다 |
| 기록의 ID | `@ref`에만 적습니다 |

- ID는 쉼표로 이어 한 줄에 적습니다. 예: `@ref  PLAN-123, PAY-210`.
- 제목, 이름 줄, 다른 태그의 문장에는 ID와 날짜를 적지 않습니다.
- 문서의 주소는 적지 않습니다. 근거가 있는 기록의 ID를 적습니다.
- 형식을 설명하는 값은 백틱으로 감쌉니다. 예: `PAY-210` 형식.

**Requires selected:** `tag-write-facts-on-tag-lines` (함께 적용)

**Incorrect 1 (기록에 있는 결정의 내용을 주석에 옮겨 적습니다):**

```ts
type ReturnReason = "changed-mind" | "defect";

const return_shipping_fee = 6_000;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 반품 배송비 계산
//
// @desc        반품 사유에 따라 고객에게 청구되는 배송비를 반환합니다.
// @constraint  단순 변심은 고객이, 상품 불량은 판매자가 왕복 배송비를 부담하기로 기획 회의에서 정했습니다(PLAN-123).
// -----------------------------------------------------------------------------------------------------------------------------------------
export const calculateReturnShippingFee = (reason: ReturnReason) => {
	if (reason === "defect") return 0;

	return return_shipping_fee;
};
```

**Correct 1 (기록의 ID만 `@ref`에 적습니다):**

```ts
type ReturnReason = "changed-mind" | "defect";

const return_shipping_fee = 6_000;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 반품 배송비 계산
//
// @desc  반품 사유에 따라 고객에게 청구되는 배송비를 반환합니다.
// @ref   PLAN-123
// -----------------------------------------------------------------------------------------------------------------------------------------
export const calculateReturnShippingFee = (reason: ReturnReason) => {
	if (reason === "defect") return 0;

	return return_shipping_fee;
};
```

> 나머지 예시와 예외는 [full rule](../rules/03-02-tag-point-to-records-with-ref.md)에 있습니다.
