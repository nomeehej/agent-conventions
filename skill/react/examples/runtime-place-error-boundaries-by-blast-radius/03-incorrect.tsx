export const ProductsPage = () => {
	const responseProductListSuspense = useProductListSuspense();
// [!code error]
	if (responseProductListSuspense.isError) return <ErrorState />;

	return <Table rows={responseProductListSuspense.data.items} />;
};
