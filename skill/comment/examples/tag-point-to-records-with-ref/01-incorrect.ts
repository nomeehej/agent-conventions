type ReturnReason = "changed-mind" | "defect";

const return_shipping_fee = 6_000;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 반품 배송비 계산
//
// @desc        반품 사유에 따라 고객에게 청구되는 배송비를 반환합니다.
// [!code error]
// @constraint  단순 변심은 고객이, 상품 불량은 판매자가 왕복 배송비를 부담하기로 기획 회의에서 정했습니다(PLAN-123).
// -----------------------------------------------------------------------------------------------------------------------------------------
export const calculateReturnShippingFee = (reason: ReturnReason) => {
	if (reason === "defect") return 0;

	return return_shipping_fee;
};
