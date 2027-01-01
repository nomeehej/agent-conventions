---
layer: brief
---

# 응답 가공의 `query.select` 배치

응답 가공은 인라인 `query.select`에서 하고 화면은 결과를 렌더하며, `select` 결과에 JSX와 핸들러를 넣지 않습니다.

서버 응답은 `query.select`에서 도메인 필드로 가공합니다.
화면에서는 그 결과를 렌더합니다.

| 작업 | 처리 위치 |
| --- | --- |
| `.map`, `.filter`, 필드 이름 변경 등 응답 가공 | `query.select` |
| 가공한 항목을 `.map`으로 JSX에 대응시키기 | 화면 렌더. JSX 요소와 클릭 핸들러를 `select` 결과에 넣지 않습니다 |
| 여러 쿼리 결과를 함께 가공 | 2.3. `select`는 자기 쿼리 데이터만 받습니다 |

`select`는 인라인으로 적습니다.
해당 구독자가 읽는 결과만 바꿉니다.
쿼리 캐시의 원본은 덮어쓰지 않습니다.
인라인 함수가 다시 실행된다는 이유만으로 `useCallback`, `useMemo`를 더하지 않습니다.
실측 병목이 있을 때만 10.1의 예외 기준을 따릅니다.

참고: [TanStack Query 문서: `select`로 구독 데이터
선택](https://tanstack.com/query/latest/docs/framework/react/guides/render-optimizations#select),
[TkDodo: React Query와 데이터 변환](https://tkdodo.eu/blog/react-query-data-transformations#3-using-the-select-option).

**Incorrect 1 (렌더에서 응답 원본 구조를 가공합니다):**

```tsx
const responseProductListSuspense = useProductListSuspense();

<Table
	rows={responseProductListSuspense.data.items.map((product) => ({
		id: product.id,
		name: product.name,
	}))}
/>;
```

**Correct 1 (`query.select`에서 화면에 필요한 형태로 가공합니다):**

```tsx
const responseProductListSuspense = useProductListSuspense(
	{},
	{
		query: {
			select: (response) => ({
				items: response.data.items.map((product) => ({id: product.id, name: product.name})),
			}),
		},
	},
);

<Table rows={responseProductListSuspense.data.items} />;
```
