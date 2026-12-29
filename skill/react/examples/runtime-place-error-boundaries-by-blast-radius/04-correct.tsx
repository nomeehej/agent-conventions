// [!code ++]
// page/products/products-page.tsx
export const ProductsPage = () => {
// [!code ++]
	const responseProductListSuspense = useProductListSuspense();

	return <Table rows={responseProductListSuspense.data.items} />;
};
