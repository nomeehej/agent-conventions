// page/products/products-page.tsx

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 화면
//
// @desc        추천 상품과 상품 목록을 각각의 경계 안에 표시합니다.
// @constraint  추천 상품의 조회에 실패한 경우에도, 상품 목록은 계속 표시됩니다.
// @constraint  상품 목록의 조회에 실패한 경우, 라우트 프레임의 오류 화면이 표시됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const ProductsPage = () => (
		<div className={clsx("productsPage__layout")}>
			<ErrorBoundary fallback={<InlineErrorState />}>
				<Suspense fallback={<RecommendationSkeleton />}>
					<ProductRecommendationSection />
				</Suspense>
			</ErrorBoundary>

			<Suspense fallback={<ProductListSkeleton />}>
				<ProductListSection />
			</Suspense>
		</div>
	);
