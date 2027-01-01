---
layer: full
readWhen: 트랜지션, 지연 값, `Suspense` 쿼리 키 갱신을 다룰 때
---

# 트랜지션과 `useDeferredValue`를 쓰는 조건

트랜지션과 `useDeferredValue`는 렌더 비용을 측정한 뒤에 씁니다.
`Suspense` 쿼리 키를 바꾸는 갱신은 측정 없이 `startTransition`으로 감쌉니다.

`startTransition`, `useTransition`, `useDeferredValue`는 렌더 비용을 측정한 뒤 사용합니다.
목록 행 수와 조작별 소요 시간을 확인합니다.
예상 규모만 근거로 삼지 않습니다.
`Suspense` 쿼리의 키를 바꾸는 갱신만 예외입니다.
이 갱신은 측정 없이 `startTransition`으로 감쌉니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"무거운 렌더나 대체 화면을 일으키는<br>갱신 함수를 직접 부르는가?"} -- 예 --> q2{"트랜지션 진행 표시가<br>필요한가?"} -- 아니요 --> r3("startTransition")
	q1 -- 아니요 --> r1("useDeferredValue")
	q2 -- 예 --> r2("useTransition 의 isPending")
```

| 상황 | 선택 |
| --- | --- |
| 직접 호출하는 상태 갱신이 무거운 렌더를 일으킴 | `startTransition`으로 호출을 감쌉니다. 프롭으로 받은 갱신 함수도 같습니다 |
| 값은 즉시 반응해야 하지만 파생 렌더는 미룰 수 있음 | `useDeferredValue`로 지연 값을 만듭니다 |
| `Suspense` 쿼리의 키를 바꾸는 갱신으로 이미 보인 내용물이 대체 화면으로 바뀜 | 측정 없이 `startTransition`으로 감쌉니다. search 파라미터가 키이면 그 갱신 호출을 직접 감쌉니다. 진행 표시는 `useTransition`의 `isPending`입니다 |
| 위와 같지만 라우터가 주소를 외부 스토어에서 읽음 | 주소에서 읽은 키를 `useDeferredValue`로 미룹니다. 외부 스토어의 갱신은 트랜지션이 되지 않아 이동을 감싸도 대체 화면이 나옵니다 |
| 갱신 함수를 호출할 수 없고 프롭, 훅 반환값만 받음 | `useDeferredValue`를 씁니다 |
| 트랜지션 진행 표시가 필요함 | 대기 상태를 주지 않는 `startTransition` 대신 `useTransition`의 `isPending`을 씁니다 |

## URL 상태 라이브러리의 `startTransition` 옵션

URL 상태 라이브러리에 넘기는 `startTransition` 옵션은 갱신 호출을 감싸는 일을 대신하지 않습니다.
그 옵션이 서버나 로더를 기다리는 동안의 진행 표시용이면 훅 자신의 상태 갱신은 감싸지 않습니다.
옵션만 넘기면 `isPending`만 바뀝니다.
이때 대체 화면은 그대로 나옵니다.

## 최적화 조건

| 무거운 작업 | 최적화 조건 |
| --- | --- |
| 하위 트리 렌더 | 같은 프롭이면 렌더를 건너뛸 수 있어야 합니다. 컴파일러가 이를 제공하지 않으면 지연 값을 받는 컴포넌트를 `memo`로 감쌉니다 |
| 함께 전달하는 객체, 콜백 | 참조를 확인합니다. 매번 달라지면 `memo`가 있어도 다시 렌더되기 때문입니다 |
| 지연 값에서 파생되는 계산 | 컴포넌트 `memo` 대신 `useMemo`로 지연 값이 바뀔 때만 재계산합니다. 측정 근거를 `@exception`으로 적습니다 |

## 유의 사항

- 입력값 자체, 폼 오류, 즉시 비활성화 같은 급한 반응은 트랜지션에 넣지 않습니다.
- `await` 뒤에는 상태 갱신을 다시 `startTransition`으로 감쌉니다. React가 트랜지션 문맥을 이어 가지 못하기 때문입니다.
- `startTransition`의 콜백은 즉시 실행됩니다. 안쪽의 무거운 동기 계산이나 네트워크 요청 자체를 미루지 않습니다.
- `useDeferredValue`는 고정 지연 시간이 없고 요청 횟수를 줄이는 디바운스도 아닙니다.

참고: [React 문서: useTransition](https://react.dev/reference/react/useTransition),
[React 문서: useDeferredValue](https://react.dev/reference/react/useDeferredValue),
[React 문서: useSyncExternalStore의 주의 사항](https://react.dev/reference/react/useSyncExternalStore#caveats),
[nuqs 문서: 옵션의 Transitions](https://nuqs.dev/docs/options),
[TanStack Query 문서: Suspense](https://tanstack.com/query/latest/docs/framework/react/guides/suspense).

**Incorrect 1 (행 20개 목록을 다시 렌더하는 갱신까지 트랜지션으로 감쌉니다):**

```tsx
const [selectedCategoryId, setSelectedCategoryId] = useState("all");
const categoryRows = responseCategoryListSuspense.data.categories.slice(0, 20);

const handleCategoryClick = (nextCategoryId: string) => {
	startTransition(() => {
		setSelectedCategoryId(nextCategoryId);
	});
};

return <CategoryRows rows={categoryRows} selectedCategoryId={selectedCategoryId} />;
```

**Correct 1 (측정 근거가 있는 갱신만 트랜지션으로 감싸고 행 20개 목록은 그대로 둡니다):**

```tsx
const handleCategoryClick = (nextCategoryId: string) => {
	setSelectedCategoryId(nextCategoryId);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상태 필터의 변경 처리
//
// @desc     선택된 상태에 따라 상품 목록의 필터를 변경합니다.
// @caution  행 12,000개에서 필터의 변경 시간이 320ms로 측정되어, 트랜지션을 제거하면 클릭의 반응이 지연됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const handleStatusFilterChange = (nextStatus: ProductStatusFilter) => {
	startTransition(() => {
		setStatusFilter(nextStatus);
	});
};
```

**Incorrect 2 (입력과 무거운 파생 렌더를 같은 값에 묶습니다):**

```tsx
const [keyword, setKeyword] = useState("");
const filteredRows = rows.filter((row) => fuzzyMatchRow(row, keyword));
```

**Correct 2 (입력은 즉시 반응하고 무거운 파생 계산만 늦춥니다):**

```tsx
const [keyword, setKeyword] = useState("");
const deferredKeyword = useDeferredValue(keyword);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검색어로 필터링된 행
//
// @desc       지연된 검색어와 일치하는 행을 반환합니다.
// @exception  행 12,000개의 필터링 시간이 180ms로 측정되어, 지연된 검색어가 변경된 경우에만 다시 계산합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const filteredRows = useMemo(() => {
	return rows.filter((row) => fuzzyMatchRow(row, deferredKeyword));
}, [deferredKeyword, rows]);

return <ProductListRows rows={filteredRows} />;
```

**Incorrect 3 (`Suspense` 쿼리의 키인 search 파라미터를 일반 갱신으로 바꿉니다):**

```tsx
const [urlParams, setUrlParams] = useQueryStates(urlParsers);

const responseProductListSuspense = useProductListSuspense({page: urlParams.page});

const handleNextPageButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	void setUrlParams({page: urlParams.page + 1});
};

<Button onClick={handleNextPageButtonClick}>다음</Button>;
```

**Correct 3 (키를 바꾸는 search 파라미터는 `setUrlParams` 호출을 `startTransition`으로 감쌉니다):**

```tsx
const [isPending, startTransition] = useTransition();
const [urlParams, setUrlParams] = useQueryStates(urlParsers);

const responseProductListSuspense = useProductListSuspense({page: urlParams.page});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 다음 페이지 버튼의 클릭 처리
//
// @desc     URL의 페이지 번호를 다음 페이지로 변경합니다.
// @caution  트랜지션을 제거하면, 다음 페이지를 조회하는 동안 표시 중인 목록이 로딩 화면으로 교체됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const handleNextPageButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	startTransition(() => {
		void setUrlParams({page: urlParams.page + 1});
	});
};

<Button disabled={isPending} onClick={handleNextPageButtonClick}>다음</Button>;
```

**Correct (`await` 뒤의 상태 갱신은 다시 `startTransition`으로 감쌉니다):**

```tsx
// -----------------------------------------------------------------------------------------------------------------------------------------
// 상태 필터의 변경 처리
//
// @desc     상품 목록을 미리 조회한 후, 선택된 상태에 따라 목록의 필터를 변경합니다.
// @caution  행 12,000개에서 필터의 변경 시간이 320ms로 측정되어, 트랜지션을 제거하면 클릭의 반응이 지연됩니다.
// @caution  await 이후의 갱신은 트랜지션에 포함되지 않으므로, startTransition을 다시 호출합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const handleStatusFilterChange = (nextStatus: ProductStatusFilter) => {
	startTransition(async () => {
		await queryClient.prefetchQuery(productListQueryOptions());

		startTransition(() => {
			setStatusFilter(nextStatus);
		});
	});
};
```

**Correct (지연 값을 받는 무거운 하위 트리는 `memo`로 감쌉니다):**

```tsx
// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 목록의 행
//
// @desc       전달된 상품을 표로 표시합니다.
// @exception  행 12,000개의 표가 검색어를 입력할 때마다 다시 렌더링되므로, 프롭스가 같은 경우 렌더링을 생략합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const ProductListRows = memo((props: ProductListRowsProps) => <Table rows={props.products} />);
```
