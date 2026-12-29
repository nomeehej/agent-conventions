// page/products/products-page.tsx
export const ProductsPage = () => {
	return (
		<div className={clsx("productsPage__layout")}>
			<ErrorBoundary
				// 추천이 실패해도 상품 목록은 그대로 쓸 수 있습니다.
				fallback={<InlineErrorState />}
			>
				<Suspense fallback={<RecommendationSkeleton />}>
					<ProductRecommendationSection />
				</Suspense>
			</ErrorBoundary>

			<Suspense
				// 실패는 라우트 프레임의 화면 경계가 처리합니다.
				fallback={<ProductListSkeleton />}
			>
				<ProductListSection />
			</Suspense>
		</div>
	);
};
