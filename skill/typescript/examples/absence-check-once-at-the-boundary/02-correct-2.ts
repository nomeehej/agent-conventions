// page/product-detail/_function/format-signed-percent.ts

// formatSignedPercent(12.5) → "+12.5%"
// formatSignedPercent(0) → "0%"
// formatSignedPercent(-3) → "-3%"
export const formatSignedPercent = (value: number) => `${value > 0 ? "+" : ""}${value}%`;
