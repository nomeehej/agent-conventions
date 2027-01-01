---
layer: full
readWhen: 컴포넌트를 만들거나 나눌 때
---

# 컴포넌트를 만드는 조건과 파일별 컴포넌트 하나

파일 하나에 컴포넌트 하나(story 제외)이고, 경계 아래 내용물, 값으로 넘김, 조건부나 반복 JSX만의 훅,
부모가 렌더한 컨텍스트 읽기, 폴더 밖이나 story, 테스트의 가져오기,
다른 화면에 있는 같은 JSX, 대체 화면, 새 창일 때만 만듭니다.
분량, 쿼리, 상태는 이유가 아니며 `Suspense` 하나의 내용물 컴포넌트는 하나입니다.

파일 하나에는 컴포넌트를 하나만 둡니다.
story 파일(`*.stories.tsx`)만 예외입니다.
컴포넌트는 아래 표의 표시가 코드에 있을 때만 만들고 나머지는 부모의 JSX로 둡니다.
`page`, `widget`, `ui`에 같은 표를 씁니다.

## 판단 기준

| 요구하는 쪽 | 경우 | 코드의 표시 |
| --- | --- | --- |
| React | 경계 아래에 있어야 함 | `Suspense`, 오류 경계 태그 안의 내용물 |
| React | 컴포넌트를 값으로 넘겨야 함 | `NiceModal.create(…)`, `icon={X}` |
| React | 훅이 조건, 반복 안에서만 돌아야 함 | 조건부로 렌더하는 JSX만 쓰는 훅, 여러 번 렌더하는 같은 JSX가 각자 쓰는 훅 |
| React | 프로바이더 아래에서 컨텍스트를 읽어야 함 | 부모가 렌더한 프로바이더의 `useXContext` 호출 |
| 다른 파일 | 폴더 밖에서 가져감 | 라우터나 다른 폴더가 가져가는 진입 파일, 진입 파일이 묶는 합성 부품 |
| 다른 파일 | story, 테스트가 마운트함 | `.stories.tsx`, 테스트 파일의 import |
| 관례 | 대체 화면, 새 창의 내용 | `fallback` 프롭에 넣는 JSX, 새 창에 렌더하는 내용 |

## 조건부, 반복 JSX의 훅

조건부로 렌더하는 JSX만 쓰는 훅이 있으면 그 JSX를 컴포넌트로 둡니다.
그 훅을 부모로 올리지 않습니다.
같은 JSX를 여러 번 렌더하면서 각자 훅이 있어야 할 때도 같습니다.
훅이 구독하는 컨텍스트와 스토어는 호출부에서 보이지 않습니다.
그런 훅을 부모로 올리면 그 JSX가 없는 화면도 다시 렌더됩니다.
상태는 부모로 올리면 JSX가 사라져도 남습니다.
부모로 올린 상태는 여러 번 렌더하는 JSX끼리 나눠 쓰게 됩니다.

## 대체 화면, 새 창, 모달

`판단 기준` 표의 관례 줄은 React가 강제하지 않지만 이름 있는 단위라 컴포넌트로 둡니다.

| 대상 | 두는 법 |
| --- | --- |
| 그 화면 모양을 따르는 대체 화면 | 그 화면의 `page`에 두고 `-skeleton`으로 이름 짓습니다 |
| 새 창의 내용. `window.open`으로 연 창의 `document.body`에 `createPortal`로 렌더하는 내용 | 그 화면의 `page`에 두고 `-window`로 이름 짓습니다 |
| `fallback` 프롭에 넣는 `ui` 컴포넌트 하나 | 새로 만들 컴포넌트가 없습니다 |
| 모달 | 본문을 `NiceModal.create((props: XProps) => …)` 안에 바로 적어 파일의 컴포넌트를 하나로 둡니다 |

## 경계 하나에 내용물 하나

`Suspense` 하나 안에 화면 구역이 여럿 보여도 경계 아래 내용물 컴포넌트는 하나입니다.
`판단 기준` 표의 다른 줄이 요구하는 컴포넌트만 그 안에서 따로 둡니다.
내용물이 길어져도 나누지 않습니다.
화면 구역은 컴포넌트 이름과 BEM 클래스 이름으로 드러냅니다.

## 컴포넌트를 만들 이유가 되지 않는 경우

| 이유 | 처리 |
| --- | --- |
| 분량이 많음 | 부모의 JSX로 둡니다 |
| 쿼리, 뮤테이션을 호출함 | 부모의 JSX로 둡니다. 나누는 기준은 `Suspense`이고 쿼리가 아닙니다 |
| 지역 상태가 있음, 폼(`useForm`)임 | 부모의 JSX로 둡니다. 조건부로 렌더하거나 여러 번 렌더하는 JSX만 쓰는 상태와 폼은 `판단 기준` 표의 훅 줄을 따릅니다 |
| 같은 JSX가 두 번 이상 필요함 | 쓰는 자리마다 적습니다. 같은 JSX를 이미 적은 다른 화면이 있으면 컴포넌트로 뺍니다. 화면에 의존하는 값은 프롭으로 받게 합니다. `widget`과 `ui` 가운데 자리는 1.1이 정합니다 |
| 감싸기만 하는 래퍼, 부모도 읽는 컨텍스트로 분기만 함 | 부모의 JSX로 둡니다. 진입 파일이 묶는 합성 부품은 `판단 기준` 표의 폴더 밖 줄을 따릅니다 |

측정된 성능 문제처럼 목록 밖의 이유로 만들면
comment 3.3에 따라 이유를 남깁니다.

## 관련 규칙

- 1.3: 파일 배치
- 7.1: 경계의 위치와 수
- 13.1: 검사

참고: [Carson Gross: Locality of Behaviour](https://htmx.org/essays/locality-of-behaviour/),
[John Carmack: 인라인 코드](https://number-none.com/blow/john_carmack_on_inlined_code.html),
[React 문서: 훅의 규칙](https://react.dev/reference/rules/rules-of-hooks).

**Incorrect 1 (함께 채워지는 내용을 경계 하나 아래 컴포넌트 둘로 나눕니다):**

```tsx
// page/products/products-page.tsx
export const ProductsPage = () => {
	return (
		<Suspense fallback={<ProductListSkeleton />}>
			<ProductListTotal />
			<ProductListTable />
		</Suspense>
	);
};
```

**Correct 1 (경계 하나에 내용물 컴포넌트 하나를 둡니다):**

```tsx
// page/products/products-page.tsx
export const ProductsPage = () => (
	<Suspense fallback={<ProductListSkeleton />}>
		<ProductListSection />
	</Suspense>
);
```

```tsx
// page/products/product-list-section.tsx
export const ProductListSection = () => {
	const responseProductListSuspense = useProductListSuspense();

	return (
		<section className={clsx("productListSection__root")}>
			<p className={clsx("productListSection__total")}>상품 {responseProductListSuspense.data.total}개</p>
			<Table rows={responseProductListSuspense.data.items} />
		</section>
	);
};
```

**Incorrect 2 (조건부로 렌더하는 버튼만 쓰는 훅을 부모가 부릅니다):**

```tsx
// page/products/product-list-section.tsx
export const ProductListSection = () => {
	const queryClient = useQueryClient();

	const [removeErrorMessage, setRemoveErrorMessage] = useState<string | null>(null);

	const responseProductListSuspense = useProductListSuspense();
	const mutationProductRemove = useProductRemove({
		mutation: {
			onSuccess: (_data, _variables, _onMutateResult, _context) => {
				void queryClient.invalidateQueries({queryKey: productListQueryKey()});
				void queryClient.invalidateQueries({queryKey: productSummaryQueryKey()});
			},
			onError: (error, _variables, _onMutateResult, _context) => {
				setRemoveErrorMessage(formatSubmitErrorMessage(error));
			},
		},
	});

	const handleDeleteButtonClick = (productId: string) => () => {
		if (mutationProductRemove.isPending) return;

		mutationProductRemove.mutate({params: {productId}});
	};

	return (
		<Fragment>
			{removeErrorMessage !== null && <p className={clsx("productListSection__error")}>{removeErrorMessage}</p>}
			<ul className={clsx("productListSection__root")}>
				{responseProductListSuspense.data.items.map((product) => (
					<li key={product.id} className={clsx("productListSection__item")}>
						{product.name}
						{product.status === "draft" && (
							<Button disabled={mutationProductRemove.isPending} onClick={handleDeleteButtonClick(product.id)}>
								삭제
							</Button>
						)}
					</li>
				))}
			</ul>
		</Fragment>
	);
};
```

**Correct 2 (조건부로 렌더하는 버튼을 컴포넌트로 두고 훅을 그 안에서 부릅니다):**

```tsx
// page/products/product-list-section.tsx
export const ProductListSection = () => {
	const responseProductListSuspense = useProductListSuspense();

	return (
		<ul className={clsx("productListSection__root")}>
			{responseProductListSuspense.data.items.map((product) => (
				<li key={product.id} className={clsx("productListSection__item")}>
					{product.name}
					{product.status === "draft" && <DeleteProductButton productId={product.id} />}
				</li>
			))}
		</ul>
	);
};
```

```tsx
// page/products/delete-product-button.tsx
export interface DeleteProductButtonProps {
	productId: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 삭제 버튼
//
// @desc     상품을 삭제하며, 삭제에 실패한 경우 버튼의 아래에 오류 문구를 표시합니다.
// @caution  상품을 삭제하면 요약 집계도 변경되므로, 목록과 요약의 쿼리를 함께 무효화합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const DeleteProductButton = (props: DeleteProductButtonProps) => {
	const queryClient = useQueryClient();

	const [removeErrorMessage, setRemoveErrorMessage] = useState<string | null>(null);

	const mutationProductRemove = useProductRemove({
		mutation: {
			onSuccess: (_data, _variables, _onMutateResult, _context) => {
				void queryClient.invalidateQueries({queryKey: productListQueryKey()});
				void queryClient.invalidateQueries({queryKey: productSummaryQueryKey()});
			},
			onError: (error, _variables, _onMutateResult, _context) => {
				setRemoveErrorMessage(formatSubmitErrorMessage(error));
			},
		},
	});

	const handleDeleteButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		if (mutationProductRemove.isPending) return;

		mutationProductRemove.mutate({params: {productId: props.productId}});
	};

	return (
		<Fragment>
			<Button disabled={mutationProductRemove.isPending} onClick={handleDeleteButtonClick}>
				삭제
			</Button>
			{removeErrorMessage !== null && <p className={clsx("deleteProductButton__error")}>{removeErrorMessage}</p>}
		</Fragment>
	);
};
```

**Incorrect 3 (감싸기만 하는 래퍼를 컴포넌트로 뗍니다):**

```tsx
// page/products/product-sidebar-panel.tsx
export const ProductSidebarPanel = (props: ProductSidebarPanelProps) => {
	return <section className={clsx("productSidebarPanel__root")}>{props.children}</section>;
};
```

**Correct 3 (래퍼는 부모 JSX로 두고 경계 아래 내용물만 컴포넌트로 둡니다):**

```tsx
// page/products/product-tree-section.tsx

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 분류 영역
//
// @desc        상품의 분류를 트리로 표시하며, 분류가 없는 경우 안내 문구를 표시합니다.
// @constraint  선택된 분류는 URL에 저장되며, 새로고침한 후에도 유지됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const ProductTreeSection = () => {
	const [urlParams, setUrlParams] = useQueryStates(urlParsers);
	const [expandedItems, setExpandedItems] = useState<string[]>([]);

	const responseProductTreeSuspense = useProductTreeSuspense(
		{},
		{query: {select: (response) => ({categoryNodes: response.data.categoryNodes.map(buildTreeItem)})}},
	);

	const handleTreeSelectedItemsChange: TreeProps["onSelectedItemsChange"] = (itemId) => {
		if (itemId === null) return;

		void setUrlParams({categoryId: itemId});
	};

	return (
		<section className={clsx("productTreeSection__root")}>
			{responseProductTreeSuspense.data.categoryNodes.length > 0 && (
				<Tree
					items={responseProductTreeSuspense.data.categoryNodes}
					expandedItems={expandedItems}
					selectedItems={urlParams.categoryId}
					onExpandedItemsChange={setExpandedItems}
					onSelectedItemsChange={handleTreeSelectedItemsChange}
				/>
			)}
			{responseProductTreeSuspense.data.categoryNodes.length === 0 && <Empty description="분류가 없습니다" />}
		</section>
	);
};
```
