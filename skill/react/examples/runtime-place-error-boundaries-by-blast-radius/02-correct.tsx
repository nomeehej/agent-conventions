// -----------------------------------------------------------------------------------------------------------------------------------------
// 추천 상품의 조회 결과
//
// @constraint  재조회에 실패한 경우, 이전에 조회된 추천 상품은 표시하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
if (responseProductRecommendationsSuspense.error && !responseProductRecommendationsSuspense.isFetching) {
	throw responseProductRecommendationsSuspense.error;
}

return <ProductRecommendations items={responseProductRecommendationsSuspense.data.items} />;
