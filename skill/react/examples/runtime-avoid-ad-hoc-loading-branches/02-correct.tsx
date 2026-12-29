// page/products/product-list-section.tsx
export const ProductListSection = () => {
	// [!code ++]
	const responseProductListSuspense = useGetProductListSuspense({keyword: urlParams.keyword, page: urlParams.page});

	return <Table rows={responseProductListSuspense.data.items} />;
};
