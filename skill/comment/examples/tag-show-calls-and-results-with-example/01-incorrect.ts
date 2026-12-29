// src/util/number/format-quantity.ts

// -----------------------------------------------------------------------------------------------------------------------------------------
// 수량의 표시용 문자열 생성
//
// [!code error]
// @desc  수량에 천 단위 쉼표를 추가하고 소수 둘째 자리로 반올림하며, 변환된 문자열을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const formatQuantity = (quantity: number | null): string => {
	if (quantity === null) return empty_display_text;

	return quantity.toLocaleString("ko-KR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
};
