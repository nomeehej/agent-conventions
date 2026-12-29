// [!code error]
// ----------------------------------------------------------------------------------------
// [!code error]
// 쿠폰의 할인 금액을 계산합니다.
// [!code error]
// @ref PAY-210
// [!code error]
// @constraint 할인 금액은 주문 금액을 초과하지 않습니다.
// [!code error]
// @desc 쿠폰의 할인율에 따라 할인 금액을 계산하며, 원 미만을 버린 금액을 반환합니다.
// ----------------------------------------------------------------------------------------
export const calculateCouponDiscount = (total: number, rate: number) => Math.min(Math.floor(total * rate), total);
