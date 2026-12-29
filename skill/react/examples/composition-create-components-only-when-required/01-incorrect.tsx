// page/products/products-page.tsx
export const ProductsPage = () => {
	return (
		<Suspense fallback={<ProductListSkeleton />}>
			{/* [!code error] */}
			<ProductListTotal />
			{/* [!code error] */}
			<ProductListTable />
		</Suspense>
	);
};
