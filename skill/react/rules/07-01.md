---
layer: full
readWhen: `Suspense` 경계를 두거나 옮길 때
---

# 쿼리를 부르는 내용물 바로 위 `Suspense` 경계 배치

`Suspense`는 쿼리를 부르는 내용물 바로 위와 나중에 열리는 모달, 패널에 두고,
스켈레톤은 디자인이나 정책이 정할 때만 만듭니다.
남길 제목, 필터, 전용 대체 화면이 모두 없으면 라우트 진입이 쿼리를 부르고 프레임의 경계에 맡깁니다.

`Suspense` 쿼리를 부르는 내용물 바로 위에 경계와 대체 화면을 둡니다.
대기는 위쪽의 가장 가까운 경계가 받습니다.
쿼리를 부르는 컴포넌트가 스스로 그린 경계는 받지 못합니다.
위쪽에 경계가 하나도 없으면 첫 화면이 모두 비어 보입니다.

```mermaid
flowchart LR
	q1{"구역이 독립적으로<br>채워져야 하는가?"} -- 아니요 --> q2{"기다리는 동안 남길<br>제목, 필터, 탭이나<br>전용 대체 화면이 있는가?"} -- 아니요 --> r3("라우트 프레임의 공용 경계,<br>진입이 쿼리 호출")
	q1 -- 예 --> r1("구역마다 경계와 내용물")
	q2 -- 예 --> r2("진입에 경계 하나,<br>내용물 하나")
```

| 상황 | 경계 위치 |
| --- | --- |
| 기다리는 동안 남길 제목, 필터, 탭이나 전용 대체 화면(스켈레톤, 오류 화면)이 있음 | 라우트 진입에 경계 하나. 남길 것은 경계 밖에 두고, 구역들은 그 아래 내용물 컴포넌트 하나의 JSX입니다 |
| 남길 것도 전용 대체 화면도 없음 | 라우트 진입이 직접 쿼리를 호출합니다. 기다리는 동안 본문 전체가 라우트 프레임의 공용 대체 화면으로 바뀝니다 |
| 구역이 독립적으로 채워져야 함 | 이때만 경계를 나눕니다. 구역마다 경계 하나에 내용물 하나입니다. 한 화면에 불필요하게 여러 겹 쌓지 않습니다 |
| 내용물 안의 구역이 따로 채워져야 함 | 그 내용물이 같은 기준으로 안쪽 경계를 놓습니다 |
| 모달, 탭, 펼친 행, 옆 패널처럼 나중에 열림 | 내용물 바로 위에 자기 `Suspense`와 오류 경계를 두고 제목과 닫기 버튼은 그 밖에 남깁니다. 경계가 없으면 이미 보이던 화면이 가려집니다 |

`fallback`에는 기본으로 `ui`의 공용 로딩 컴포넌트를 넣습니다.
스켈레톤은 디자인이나 프로젝트의 정책이 정했을 때만 만들고, 경계 하나에 그 구역 전체를 그린 컴포넌트 하나를 둡니다.
스켈레톤의 요소마다 경계를 나누지 않습니다.
대체 화면의 컨테이너, 높이는 css 6.3을 따릅니다.
조건을 바꿀 때 보이던 내용을 남기는 방법은 10.3을 따릅니다.

참고: [React 문서: Suspense, 중첩 경계로 로딩 순서 만들기](https://react.dev/reference/react/Suspense),
[TanStack Query 문서: Suspense](https://tanstack.com/query/latest/docs/framework/react/guides/suspense).

**Incorrect 1 (필터가 있는 진입이 쿼리를 직접 불러 첫 로딩에 필터까지 가려집니다):**

```tsx
// page/orders/orders-page.tsx
export const OrdersPage = () => {
	const responseOrderListSuspense = useGetOrderListSuspense();

	return (
		<Fragment>
			<OrderFilterPanel />
			<Table rows={responseOrderListSuspense.data.items} />
		</Fragment>
	);
};
```

**Correct 1 (필터는 경계 밖에 남기고, 전용 스켈레톤이 없어 공용 로딩 컴포넌트를 씁니다):**

```tsx
// page/orders/orders-page.tsx
export const OrdersPage = () => (
	<Fragment>
		<OrderFilterPanel />
		<Suspense fallback={<Spinner />}>
			<OrderListSection />
		</Suspense>
	</Fragment>
);
```

**Correct (남길 것도 전용 대체 화면도 없으면 진입이 쿼리를 부르고 라우트 프레임의 경계에 맡깁니다):**

```tsx
// page/products/products-page.tsx
export const ProductsPage = () => {
	const responseProductListSuspense = useProductListSuspense();

	return <Table rows={responseProductListSuspense.data.items} />;
};
```

**Correct (나중에 열리는 모달은 틀 안에 자기 경계를 둡니다):**

```tsx
// page/orders/order-detail-modal.tsx
export const OrderDetailModal = NiceModal.create((props: OrderDetailModalProps) => {
	const modal = useModal();

	return (
		<Modal title="주문 상세" isOpen={modal.visible} onClose={modal.hide}>
			<ErrorBoundary fallback={<InlineErrorState />}>
				<Suspense fallback={<Spinner />}>
					<OrderDetailSection orderId={props.orderId} />
				</Suspense>
			</ErrorBoundary>
		</Modal>
	);
});
```
