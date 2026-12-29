// page/product-list/product-list-page.tsx

const responseProductSearchSuspense = useSuspenseQuery({
	...productSearchQueryOptions(),
	select: (response) => ({...response, rows: response.rows ?? []}),
});

const productIds = responseProductSearchSuspense.data.rows.map((row) => row.id);
