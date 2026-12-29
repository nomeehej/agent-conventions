# Combine Multiple Queries With `combine`

**Impact: MEDIUM (여러 응답의 가공 위치를 통일하고 화면 본문의 별칭을 줄입니다)**

둘 이상의 쿼리 결과를 하나로 합칠 때는 값을 렌더하는 내용물에서 `combine`을 인라인으로 씁니다.
결과를 합칠 필요와 요청을 병렬로 시작할 필요는 따로 판단합니다.

### 판단 기준

```mermaid
flowchart LR
	q1{"결과를 하나로<br>합치는가?"} -- 예 --> q2{"Suspense 쿼리인가?"} -- 예 --> r2("useSuspenseQueries + combine")
	q1 -- 아니요 --> r1("합친 값을 만들지 않고<br>결과를 따로 읽기")
	q2 -- 아니요 --> r3("useQueries + combine")
```

| 상황 | 선택 |
| --- | --- |
| Suspense 쿼리 결과를 합침 | `useSuspenseQueries` + `combine`. `isPending`을 만들어 내보내지 않습니다 |
| 일반 쿼리 결과를 합침 | `useQueries` + `combine`. 실제 대기, 실패 상태도 함께 다룹니다 |
| 결과를 각각 렌더함 | 합친 값을 만들지 않습니다. Suspense 병렬 실행이 필요하면 `useSuspenseQueries`를 `[responseProductListSuspense, responseCategoryListSuspense]`처럼 배열 구조분해로 받아 결과를 따로 읽습니다 |
| 일반 쿼리의 뒤 요청이 앞 결과를 입력으로 받음 | `enabled`로 입력이 준비된 뒤 실행합니다 |
| Suspense 쿼리의 뒤 요청이 앞 결과를 입력으로 받음 | 같은 컴포넌트에서 `useSuspenseQuery`를 순서대로 호출합니다 |

`useSuspenseQuery`, `useSuspenseQueries`는 `enabled`를 받지 않습니다.
필수 입력이 없으면 쿼리를 호출하는 자식의 렌더를 보류합니다.
독립적인 Suspense 쿼리도 같은 컴포넌트에서 따로 호출하면 앞 요청부터 순서대로 실행됩니다.

### 인라인 `combine`의 참조

인라인 `combine`은 렌더마다 다시 실행됩니다.
그래도 `useCallback`을 더하지 않습니다.
결과는 구조 공유로 안정적이기 때문입니다.
공식 문서에서는 안정 참조를 권합니다.
다만 이 규칙은 `perf-avoid-defensive-memoization`을 따릅니다.
무거운 `combine`만 실측 뒤에 안정 참조로 뺍니다.

### 관련 규칙

- `data-shape-query-data-with-select`: 한 쿼리만 가공하는 경우
- `ownership-prefer-plain-ts-for-local-react-helpers`: 조합을 커스텀 훅으로 옮기는 기준

참고: [TanStack Query 문서: `useQueries`의
`combine`](https://tanstack.com/query/latest/docs/framework/react/reference/functions/useQueries),
[TanStack Query 문서: 병렬 쿼리](https://tanstack.com/query/latest/docs/framework/react/guides/parallel-queries).

**Incorrect 1 (화면 본문에서 두 응답을 꺼내 합칩니다):**

```tsx
const responseProductListSuspense = useProductListSuspense();
const responseCategoryListSuspense = useCategoryListSuspense();

const rows = responseProductListSuspense.data.items.map((product) => ({
	id: product.id,
	categoryName: responseCategoryListSuspense.data.categories.find(
		(category) => category.id === product.categoryId,
	)?.name,
}));
```

**Correct 1 (값을 렌더하는 내용물이 인라인 `combine`으로 합칩니다):**

```tsx
export const ProductTableSection = () => {
	// ----------------------------------------------------------------------------------------
	// 상품 목록과 분류 목록 조회
	//
	// 분류 이름이 목록 응답에 없으므로 두 응답을 표 행으로 병합합니다.
	// ----------------------------------------------------------------------------------------
	const responseProductRowsSuspense = useSuspenseQueries({
		queries: [productListQueryOptions(), categoryListQueryOptions()],
		combine: ([productResult, categoryResult]) => {
			// 분류 응답의 id는 유일하므로 Map 키가 충돌하지 않습니다.
			const categoryById = new Map(categoryResult.data.categories.map((category) => [category.id, category]));

			return {
				rows: productResult.data.items.map((product) => ({
					id: product.id,
					name: product.name,
					categoryName: categoryById.get(product.categoryId)?.name,
				})),
			};
		},
	});

	return <Table rows={responseProductRowsSuspense.rows} />;
};
```

> 나머지 예시와 예외는 [full rule](../rules/02-03-data-combine-multiple-queries-with-combine.md)에 있습니다.
