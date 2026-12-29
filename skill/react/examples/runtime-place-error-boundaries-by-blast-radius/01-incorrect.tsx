// [!code error]
// 이 화면은 낡은 추천을 계속 보이면 안 됩니다. 그런데 재조회 실패를 던지지 않습니다.
return <ProductRecommendations items={responseProductRecommendationsSuspense.data.items} />;
