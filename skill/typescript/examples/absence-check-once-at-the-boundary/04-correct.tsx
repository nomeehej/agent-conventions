// page/product-detail/product-detail-summary.tsx
{isNotNil(summary.changeRate) && (
	<Badge tone={toSignedTone(summary.changeRate)}>{formatSignedPercent(summary.changeRate)}</Badge>
)}
