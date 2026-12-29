// util/money/format-signed-amount.ts

// -----------------------------------------------------------------------------------------------------------------------------------------
// 부호가 있는 금액 변환
//
// @desc     금액의 부호를 달러 기호의 앞에 붙이며, 소수 둘째 자리까지 표시된 문자열을 반환합니다.
// @example  ({value: 12.5, currency: "USD"}) → "+$12.50"
// @example  ({value: -3, currency: "USD"}) → "-$3.00"
// @example  ({value: 0, currency: "USD"}) → "+$0.00"
// @example  ({value: 1234.567, currency: "USD"}) → "+$1234.57"
// -----------------------------------------------------------------------------------------------------------------------------------------
export const formatSignedAmount = (amount: Amount): string => `${amount.value < 0 ? "-" : "+"}$${Math.abs(amount.value).toFixed(2)}`;
