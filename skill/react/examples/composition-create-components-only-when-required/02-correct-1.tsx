// page/products/products-page.tsx
export const ProductsPage = () => {
	return (
		<Suspense fallback={<ProductListSkeleton />}>
			{/* [!code ++] */}
			<ProductListSection />
		</Suspense>
	);
};
