---
layer: full
readWhen: `useQuery`나 로딩 분기를 쓸 때
---

# `Suspense` 쿼리로 읽는 데이터와 본문 분기 제한

구역의 본문은 `Suspense` 쿼리로 읽어 로딩과 오류를 분기하지 않습니다.
`useQuery`는 비워 둬도 되는 덧붙임과, 조건 변경을 구역마다 따로 반영해야 할 때만 씁니다.

화면에 보일 데이터는 기본으로 `Suspense` 쿼리로 읽습니다.
로딩과 오류는 경계나 라우트 프레임이 그리므로 화면 본문에서 분기하지 않습니다.

## 쿼리 선택

| 데이터 | 쿼리 |
| --- | --- |
| 그 구역의 본문. 목록, 표, 상세 | `Suspense` 쿼리 |
| 이미 보이는 본문에 덧붙어 비워 두어도 됨. 제목 옆 배지, 자동 완성 후보 | `useQuery`. `Suspense` 쿼리로 읽으면 대기와 실패가 경계로 올라가 본문까지 가립니다 |
| 조건을 바꿀 때 구역마다 따로 새 값으로 바뀌어야 함 | `useQuery`와 `placeholderData`. 지연 값은 모든 구역을 한꺼번에 바꿉니다. 이때만 본문이 첫 로딩과 오류를 그립니다 |

어느 쪽인지 애매하면 `Suspense` 쿼리로 읽습니다.
`useQuery`로 비워 둔 자리는 실패해도 화면에 드러나지 않습니다.
기획이 다르게 정했으면 기획을 따릅니다.
필수 입력이 없을 수 있으면 2.3에 따라 쿼리를 호출하는 자식의 렌더를 보류합니다.

## 본문에서 쓰는 상태 값

| 플래그 | 사용 기준 |
| --- | --- |
| Suspense 쿼리의 `isPending` | 타입이 `false`로 고정되어 분기가 실행되지 않는 코드입니다 |
| 쿼리의 `isFetching` | 백그라운드 재조회 표시처럼 이미 렌더된 화면을 보조할 때만 씁니다 |
| Suspense 쿼리의 `isError` | 초기 실패는 경계가 받습니다. 본문에 대체 화면을 만들지 않습니다 |
| 뮤테이션의 `isPending` | 버튼 비활성화, 저장 중 배지 등에 씁니다 |

캐시가 있는 재조회 실패는 7.3을 따릅니다.
`Suspense` 쿼리로 읽는 본문에는 외부 SDK나 폼이 잘못된 값으로 초기화될 때만 가림 분기를 둡니다.
이때는 comment 3.3에 따라 이유를 남깁니다.

참고: [TanStack Query 문서: Suspense](https://tanstack.com/query/latest/docs/framework/react/guides/suspense),
[React 문서: Suspense](https://react.dev/reference/react/Suspense).

**Incorrect 1 (구역의 본문인 목록을 `useQuery`로 읽고 로딩과 오류를 분기합니다):**

```tsx
// page/products/product-list-section.tsx
export const ProductListSection = () => {
	const responseProductList = useGetProductList({keyword: urlParams.keyword, page: urlParams.page});

	if (responseProductList.isPending) return <ScreenSkeleton />;
	if (responseProductList.isError) return <ProductListFailure error={responseProductList.error} />;

	return <Table rows={responseProductList.data.items} />;
};
```

**Correct 1 (`Suspense` 쿼리로 읽고 로딩과 실패는 이 내용물 위의 경계가 받습니다):**

```tsx
// page/products/product-list-section.tsx
export const ProductListSection = () => {
	const responseProductListSuspense = useGetProductListSuspense({keyword: urlParams.keyword, page: urlParams.page});

	return <Table rows={responseProductListSuspense.data.items} />;
};
```

**Incorrect 2 (다시 불러오는 중에 화면 전체를 가립니다):**

```tsx
if (responseUserGetItemSuspense.isFetching) return <Spinner />;

return <UserCardName value={responseUserGetItemSuspense.data.name} />;
```

**Correct 2 (갱신 상태는 이미 렌더된 화면을 보조하는 표시에만 씁니다):**

```tsx
return (
	<Fragment>
		<UserCardName value={responseUserGetItemSuspense.data.name} />
		{responseUserGetItemSuspense.isFetching && <RefreshIndicator />}
	</Fragment>
);
```

**Correct (비워 두어도 되는 배지는 `useQuery`로 읽어 실패해도 목록이 남습니다):**

```tsx
// page/orders/order-list-section.tsx
export const OrderListSection = () => {
	const responseOrderListSuspense = useGetOrderListSuspense();
	const responseUnpaidOrderCount = useGetUnpaidOrderCount();

	return (
		<section className={clsx("orderListSection__root")}>
			<h2 className={clsx("orderListSection__title")}>
				주문
				{responseUnpaidOrderCount.data !== undefined && <span className={clsx("orderListSection__badge")}>{responseUnpaidOrderCount.data.count}</span>}
			</h2>
			<Table rows={responseOrderListSuspense.data.items} />
		</section>
	);
};
```

**Correct (외부 SDK가 잘못 초기화되므로 `@exception`에 근거를 적고 로딩 동안 가립니다):**

```tsx
// -----------------------------------------------------------------------------------------------------------------------------------------
// 결제 금액의 재조회
//
// @exception  결제 위젯에는 마운트 시점의 금액만 반영되므로, 재조회 중인 경우 위젯 대신 로딩 화면을 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
if (responseOrderAmountSuspense.isFetching) return <OrderAmountLoadingScreen />;

return <PaymentWidgetSection amount={responseOrderAmountSuspense.data.confirmedAmount} />;
```
