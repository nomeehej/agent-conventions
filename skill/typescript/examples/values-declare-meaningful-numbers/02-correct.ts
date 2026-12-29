// page/products/products-page.tsx

// [!code ++]
const retry_max_attempts = 42;

// [!code ++]
const responseProductListSuspense = useSuspenseQuery({...productListQueryOptions(), retry: retry_max_attempts});
