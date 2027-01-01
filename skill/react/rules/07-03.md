---
layer: full
readWhen: 오류 경계나 재시도를 다룰 때
---

# 오류 뒤 유지할 화면 범위에 따른 오류 경계 배치

앱 오류 경계는 반드시 두고, 화면과 구역의 경계는 실패 뒤에도 남겨야 할 범위로 정합니다.

오류 경계는 실패 후에도 남겨야 할 화면 범위로 정합니다.
앱 경계는 반드시 둡니다.
초기 실패를 받을 경계가 없으면 화면 전체가 빈 채로 남을 수 있기 때문입니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"나머지 구역만으로도<br>쓸모가 있는가?"} -- 아니요 --> q2{"내비게이션과 라우트 프레임은<br>남겨야 하는가?"} -- 아니요 --> r3("앱 경계")
	q1 -- 예 --> r1("구역 경계")
	q2 -- 예 --> r2("화면 경계")
```

| 층 | 위치 | 오류 뒤 남는 화면 |
| --- | --- | --- |
| 앱 | 루트에 한 번 | 없음. 마지막 안전망입니다 |
| 화면 | 그 화면만의 오류 화면이 있으면 라우트 진입. 없으면 라우트 프레임 | 내비게이션과 라우트 프레임 |
| 구역 | `Suspense` 경계를 놓는 컴포넌트 | 같은 화면의 다른 구역 |

목록 실패 후 옆 필터로 할 수 있는 일이 없다면 화면 경계로 충분합니다.
로딩, 오류 경계는 같은 컴포넌트가 조립합니다.
오류 경계 하나가 `Suspense` 경계 여럿을 함께 감쌀 수 있습니다.
내용물은 `Suspense` 경계마다 하나입니다.
위치는 7.1을 따릅니다.

## 실패 상황별 처리

| 실패 상황 | 처리 |
| --- | --- |
| Suspense 쿼리에 표시할 캐시 데이터가 없음 | 렌더 중 던진 오류를 경계가 받습니다 |
| 기존 데이터가 있는 재조회 실패 | 기본적으로 데이터를 계속 보여 줍니다. 모든 실패를 경계로 보내야 할 때만 재조회가 끝난 뒤 명시적으로 던집니다 |
| 일반 이벤트 핸들러, 비동기 콜백 오류 | 경계가 자동으로 받지 않습니다. 사용자 액션은 2.5를 따릅니다 |
| 트랜지션 Action 오류, 라이브러리가 렌더에서 다시 던진 오류 | 경계가 받습니다. 렌더에서 던져지기 때문입니다. 일반 핸들러 오류와 구분합니다 |

## 경계 구현과 재시도

오류 포착 구현은 `ui`의 `ErrorBoundary`에서 한 번만 제공합니다.
이 구현은 `react-error-boundary` 같은 라이브러리에 맡길 수 있습니다.
라우터가 주는 라우트 오류 화면과 `ui`의 `ErrorBoundary`를 같은 실패 범위에 겹쳐 쓰지 않습니다.

`react-error-boundary`를 쓰면 정상 화면은 유지하면서 오류 상태만 초기화하도록 URL 변경을 `resetKeys`에 연결합니다.
경계의 `key`는 바꾸지 않습니다.
재시도 버튼은 대체 화면에서 오류 경계의 재시도 함수를 호출합니다.
경계의 `onReset`에는 `useQueryErrorResetBoundary`의 `reset`을 연결합니다.
그 훅은 경계를 놓는 컴포넌트가 직접 부릅니다.

참고: [React 문서: Component, 오류 경계로 렌더 오류 잡기](https://react.dev/reference/react/Component),
[TanStack Query 문서: Suspense와 오류 경계](https://tanstack.com/query/latest/docs/framework/react/guides/suspense),
[react-error-boundary README: resetKeys와 onReset](https://github.com/bvaughn/react-error-boundary),
[React Router 문서: 라우트의 `ErrorBoundary`](https://reactrouter.com/how-to/error-boundary),
[TanStack Router 문서: `errorComponent`로 오류
처리](https://tanstack.com/router/latest/docs/framework/react/guide/data-loading),
[Next.js 문서: `error.js`](https://nextjs.org/docs/app/api-reference/file-conventions/error).

**Incorrect 1 (캐시가 있는 재조회 실패도 자동으로 경계에 전달된다고 가정합니다):**

```tsx
// -----------------------------------------------------------------------------------------------------------------------------------------
// 추천 상품의 조회 결과
//
// @constraint  재조회에 실패한 경우, 이전에 조회된 추천 상품은 표시하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
return <ProductRecommendations items={responseProductRecommendationsSuspense.data.items} />;
```

**Correct 1 (낡은 데이터를 허용하지 않는 화면만 재조회 실패를 경계로 보냅니다):**

```tsx
// -----------------------------------------------------------------------------------------------------------------------------------------
// 추천 상품의 조회 결과
//
// @constraint  재조회에 실패한 경우, 이전에 조회된 추천 상품은 표시하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
if (responseProductRecommendationsSuspense.error && !responseProductRecommendationsSuspense.isFetching) {
	throw responseProductRecommendationsSuspense.error;
}

return <ProductRecommendations items={responseProductRecommendationsSuspense.data.items} />;
```

**Incorrect 2 (경계 없이 화면 본문에서 실패를 분기합니다):**

```tsx
export const ProductsPage = () => {
	const responseProductListSuspense = useProductListSuspense();
	if (responseProductListSuspense.isError) return <ErrorState />;

	return <Table rows={responseProductListSuspense.data.items} />;
};
```

**Correct 2 (화면 층 경계가 오류를 받으므로 본문에 성공 경로만 남깁니다):**

```tsx
// page/products/products-page.tsx
export const ProductsPage = () => {
	const responseProductListSuspense = useProductListSuspense();

	return <Table rows={responseProductListSuspense.data.items} />;
};
```

**Correct (라우트 프레임이 화면 층 오류 경계와 로딩 경계를 조립합니다):**

```tsx
// page/(main)/main-frame.tsx
export const MainFrame = () => {
	const location = useLocation();

	return (
		<div className={clsx("mainFrame__root")}>
			<AppNavigation />

			<main className={clsx("mainFrame__main")}>
				<ErrorBoundary resetKeys={[location.pathname, location.search]} fallback={<ScreenErrorState />}>
					<Suspense fallback={<ScreenSkeleton />}>
						<Outlet />
					</Suspense>
				</ErrorBoundary>
			</main>
		</div>
	);
};
```

**Correct (나머지 구역만으로도 쓸모가 있을 때만 구역 경계를 둡니다):**

```tsx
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
```

**Correct (재시도는 오류 경계와 쿼리 오류를 초기화하고 하위 트리를 다시 마운트합니다):**

```tsx
// page/products/products-page.tsx
export const ProductsPage = () => {
	const queryErrorResetBoundary = useQueryErrorResetBoundary();

	return (
		<ErrorBoundary
			onReset={queryErrorResetBoundary.reset}
			fallbackRender={(fallbackProps) => (
				<InlineErrorState
					retryLabel="다시 불러오기"
					onRetry={fallbackProps.resetErrorBoundary}
				/>
			)}
		>
			<Suspense fallback={<RecommendationSkeleton />}>
				<ProductRecommendationSection />
			</Suspense>
		</ErrorBoundary>
	);
};
```
