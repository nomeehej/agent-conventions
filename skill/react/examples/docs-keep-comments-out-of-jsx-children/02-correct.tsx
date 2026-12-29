// page/products/products-page.tsx
export const ProductsPage = () => {
	return (
		<section className={clsx("productsPage__root")}>
			<div className={clsx("productsPage__filter")}>
				<ProductSearchField />
				<ProductBrowseActions />
			</div>
			<Suspense
				// [!code ++]
				// 실패는 라우트 프레임의 화면 경계가 처리합니다.
				fallback={<ScreenSkeleton />}
			>
				<ProductListSection />
			</Suspense>
		</section>
	);
};
