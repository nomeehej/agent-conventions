// util/number/format-quantity.ts

// [!code ++]
// formatQuantity(1234) → "1,234.00"
// [!code ++]
// formatQuantity(1234.567) → "1,234.57"
// [!code ++]
// formatQuantity(0) → "0.00"
// [!code ++]
// formatQuantity(null) → "-"
export const formatQuantity = (quantity: number | null): string => {
	if (quantity === null) return empty_display_text;

	return quantity.toLocaleString("ko-KR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
};
