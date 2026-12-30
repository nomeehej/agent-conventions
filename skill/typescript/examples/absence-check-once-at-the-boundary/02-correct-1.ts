// page/product-detail/_function/get-signed-tone.ts

// [!code ++]
export const getSignedTone = (value: number): Tone => {
// [!code ++]
	if (value === 0) return "neutral";

	return value > 0 ? "positive" : "negative";
};
