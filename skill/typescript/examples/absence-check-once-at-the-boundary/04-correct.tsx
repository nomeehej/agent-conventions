// page/product-detail/product-detail-summary.tsx
{isNotNil(summary.changeRate) && (
	<Badge tone={getSignedTone(summary.changeRate)}>{formatSignedPercent(summary.changeRate)}</Badge>
)}
