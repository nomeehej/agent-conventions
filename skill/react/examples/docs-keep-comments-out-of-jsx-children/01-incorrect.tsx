// page/products/products-page.tsx
export const ProductsPage = () => {
	return (
		<section className={clsx("productsPage__root")}>
			{/* [!code error] */}
			{/* 검색어 입력과 목록 보기 동작 */}
			<div className={clsx("productsPage__filter")}>
				<ProductSearchField />
				<ProductBrowseActions />
			</div>
			{/* [!code error] */}
			{/* 상품 목록. 실패는 라우트 프레임의 화면 경계가 처리합니다. */}
			<Suspense fallback={<ScreenSkeleton />}>
				<ProductListSection />
			</Suspense>
		</section>
	);
};
