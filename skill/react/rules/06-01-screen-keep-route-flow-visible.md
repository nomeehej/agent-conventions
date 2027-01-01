---
layer: full
readWhen: 라우트 진입이나 조회, 뮤테이션의 소유자를 바꿀 때
---

# 라우트 진입 파일과 경계 아래 내용물의 책임 구분

라우트 진입은 경계와 경계 밖 JSX를 맡고, 조회와 뮤테이션은 쓰는 컴포넌트가 직접 소유해 대신 내리지 않습니다.
내용물이 이미 읽은 목록 항목은 프롭으로 내립니다.

라우트 진입은 경계 배치와 경계 밖 JSX를 맡습니다.
서버 데이터와 동작은 경계 아래 내용물이 소유합니다.

## 라우트 진입의 책임

| 책임 | 범위 |
| --- | --- |
| 경계 배치 | `Suspense`와 오류 경계를 진입이 놓습니다. 경계 수는 7.1을 따릅니다 |
| 경계 밖 JSX | 경계 위, 옆에 놓이는 필터 입력, 배치 요소 같은 JSX를 진입이 직접 적습니다. 컴포넌트로 뗄지는 5.10이 정합니다 |
| 화면 전체 이펙트 | `document.title`처럼 화면 전체에 걸친 동기화를 소유합니다 |

## 데이터와 동작의 소유자

| 데이터, 동작 | 소유 위치 |
| --- | --- |
| 서버 응답 | 경계 아래 내용물이 쿼리 키로 직접 읽습니다. 내용물이 이미 읽은 값(목록 항목)을 조건부나 반복 컴포넌트에 내릴 때는 프롭스를 씁니다 |
| 뮤테이션 | 동작을 일으키는 컴포넌트가 소유합니다 |
| 라우트 params, search 파라미터 | 사용처에서 라우터의 params 훅과 search 파라미터 바인딩으로 직접 읽고 씁니다. 바인딩 이름은 8.6을 따릅니다 |
| 여러 응답을 합친 파생값 | 값을 렌더하는 내용물이 인라인 `combine`을 소유합니다 |
| 화면 이동 | 이동을 일으키는 컴포넌트가 라우터의 이동 API를 직접 부릅니다. 진입은 이동 흐름을 따로 조립하지 않습니다 |

## 진입이 쿼리를 직접 부르는 화면

기다리는 동안 남길 제목, 필터, 탭도 전용 대체 화면(스켈레톤, 오류 화면)도 없으면 진입이 내용물을 겸합니다.
이때만 진입이 쿼리를 직접 부르고 경계는 라우트 프레임의 공용 경계가 맡습니다.
경계만을 위한 빈 컴포넌트는 만들지 않습니다.

## 여러 곳이 읽는 같은 데이터

| 상황 | 처리 |
| --- | --- |
| 한 경계 아래의 구역들이 같은 데이터를 읽음 | 내용물 하나가 쿼리를 한 번 부르고 구역들은 그 값을 읽습니다 |
| 경계가 다른 내용물끼리 같은 데이터가 필요함 | 프롭으로 내리지 않고 각자 같은 쿼리 키로 읽습니다 |
| 같은 데이터 요청이 여러 번 나감 | `staleTime`, `refetchOnMount`, 쿼리 키가 서로 같은지 먼저 확인합니다 |
| 부모의 대기로 자식 요청이 늦어짐 | 대기 전에 실행되는 컴포넌트에서 같은 쿼리 키를 `usePrefetchQuery`로 먼저 요청합니다 |

참고: [TkDodo: React Query와 컴포넌트 계층의 관심사
분리](https://tkdodo.eu/blog/react-query-as-a-state-manager#a-note-on-separation-of-concerns),
[TanStack Query 문서: 컴포넌트에서 미리
가져오기](https://tanstack.com/query/latest/docs/framework/react/guides/prefetching#prefetch-in-components).

**Incorrect 1 (라우트 진입이 쿼리를 대신 읽어 프롭으로 내립니다):**

```tsx
// page/products/products-page.tsx
export const ProductsPage = () => {
	const [urlParams] = useQueryStates(urlParsers);
	const responseProductListSuspense = useProductListSuspense({page: urlParams.page});

	return (
		<Fragment>
			<ProductFilterBar />
			<ProductListSection products={responseProductListSuspense.data.items} />
		</Fragment>
	);
};
```

**Correct 1 (라우트 진입은 경계 배치와 경계 밖 JSX만 맡습니다):**

```tsx
// page/products/products-page.tsx
export const ProductsPage = () => (
	<Fragment>
		<ProductFilterBar />
		<Suspense fallback={<ProductListSkeleton />}>
			<ProductListSection />
		</Suspense>
	</Fragment>
);
```

**Correct (경계 아래 내용물이 자신의 쿼리 키로 데이터를 읽고 저장까지 소유합니다):**

```tsx
// page/products/product-list-section.tsx

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 목록 영역
//
// @desc        URL의 페이지 번호에 해당하는 상품을 표로 표시하며, 표에서 입력된 상품을 저장합니다.
// @constraint  새로운 상품은 첫 페이지의 최상단에 표시되므로, 저장한 후 첫 페이지로 이동합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const ProductListSection = () => {
	const queryClient = useQueryClient();

	const [urlParams, setUrlParams] = useQueryStates(urlParsers);
	const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);

	const responseProductListSuspense = useProductListSuspense(
		{page: urlParams.page},
		{query: {select: (response) => ({items: response.data.items})}},
	);

	const mutationProductSave = useProductSave({
		mutation: {
			onSuccess: (_data, _variables, _onMutateResult, _context) => {
				void queryClient.invalidateQueries({queryKey: productListQueryKey()});

				startTransition(() => {
					void setUrlParams({page: 1});
				});
			},
			onError: (error, _variables, _onMutateResult, _context) => {
				setSaveErrorMessage(formatSubmitErrorMessage(error));
			},
		},
	});

	const handleProductSave: TableProps["onSave"] = (formValues) => {
		if (mutationProductSave.isPending) return;

		mutationProductSave.mutate({data: buildProductSaveRequest(formValues)});
	};

	return (
		<Fragment>
			{saveErrorMessage !== null && <p className={clsx("productListSection__error")}>{saveErrorMessage}</p>}
			<Table rows={responseProductListSuspense.data.items} onSave={handleProductSave} />
		</Fragment>
	);
};
```
