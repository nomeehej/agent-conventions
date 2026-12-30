// page/product-detail/_function/get-signed-tone.ts
// [!code error]
export const getSignedTone = (value: number | null | undefined): Tone => {
// [!code error]
	if (isNil(value) || value === 0) return "neutral";

	return value > 0 ? "positive" : "negative";
};
