// page/product-detail/product-detail-page.tsx

const responseSummarySuspense = useSuspenseQuery({
	...productDetailSummaryQueryOptions(productId),
	select: (response) => ({
		...response,
		changeRate: isNotNil(response.changeRate) ? response.changeRate : undefined,
	}),
});
