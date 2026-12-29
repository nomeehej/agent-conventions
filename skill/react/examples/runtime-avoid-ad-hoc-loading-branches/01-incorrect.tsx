// page/products/product-list-section.tsx
export const ProductListSection = () => {
	// [!code error]
	const responseProductList = useGetProductList({keyword: urlParams.keyword, page: urlParams.page});

	// [!code error]
	if (responseProductList.isPending) return <ScreenSkeleton />;
	// [!code error]
	if (responseProductList.isError) return <ProductListFailure error={responseProductList.error} />;

	return <Table rows={responseProductList.data.items} />;
};
