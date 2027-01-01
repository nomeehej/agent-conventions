---
layer: brief
---

# 화면 코드의 이른 추상화 금지

반복이 보인다는 이유만으로 훅, 컴포넌트, 함수를 뽑지 않고, 한 곳만 쓰는 함수는 파일 최상위에 쌓지 않습니다.

반복이 보인다는 이유만으로 공용 훅, 컴포넌트, 보조 함수를 추출하지 않습니다.
먼저 흐름을 같은 파일에서 읽을 수 있도록 정리합니다.

## 먼저 시도할 방법

| 먼저 시도할 방법 | 유지할 위치 |
| --- | --- |
| 빈 줄로 단계를 나눠 정리 | 한 함수 안 |
| 화면 흐름이 보이도록 JSX 정리 | 화면 지역 JSX |
| 한 번만 쓰는 작은 변환, `href` 조립 | 사용처 |

한 컴포넌트, 핸들러, 쿼리 `select`만 쓰는 보조 함수를 별도 모듈이나 같은 파일 최상위에 쌓지 않습니다.
계산에 함수가 필요하면 그 컴포넌트 안 지역 함수로 둡니다.
이름을 붙이기 좋다는 이유만으로 흐름을 여러 파일에 나누지 않습니다.

## 추출 허용 경계

| 추출 대상 | 허용 경계 |
| --- | --- |
| 컴포넌트 | 5.10 |
| 함수 | typescript 3.3 |
| 훅 | 1.6 |

참고: [Sandi Metz: 잘못된 추상화](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction),
[John Carmack: 인라인 코드](https://number-none.com/blow/john_carmack_on_inlined_code.html),
[React 문서: 커스텀 훅을 쓸 때](https://react.dev/learn/reusing-logic-with-custom-hooks#when-to-use-custom-hooks).

**Incorrect 1 (컴포넌트 하나만 쓰는 단계 보조 함수를 파일 최상위에 따로 둡니다):**

```tsx
const buildEditHref = ({editHrefBase, row}: {editHrefBase: string; row: ProductRow}) =>
	`${editHrefBase}${row.id}/`;

const buildProductRows = (response: ProductListResponse) =>
	response.data.items.map((product) => ({id: product.id, name: product.name}));

export const ProductListTable = (props: ProductListTableProps) => {
	const responseProductListSuspense = useProductListSuspense({}, {query: {select: buildProductRows}});

	return responseProductListSuspense.data.map((row) => (
		<a href={buildEditHref({editHrefBase: props.editHrefBase, row})} key={row.id}>
			{row.name}
		</a>
	));
};
```

**Correct 1 (작은 쿼리 가공과 `href` 조립은 사용처에 둡니다):**

```tsx
export const ProductListTable = (props: ProductListTableProps) => {
	const responseProductListSuspense = useProductListSuspense(
		{},
		{query: {select: (response) => response.data.items.map((product) => ({id: product.id, name: product.name}))}},
	);

	return responseProductListSuspense.data.map((row) => (
		<a href={`${props.editHrefBase}${row.id}/`} key={row.id}>
			{row.name}
		</a>
	));
};
```

**Incorrect 2 (한 화면만 쓰는 코드를 공용 훅으로 먼저 빼냅니다):**

```tsx
// page/products/products-page.tsx
import {useProductFilterForm} from "@/page/products/_hook/use-product-filter-form";

export const ProductsPage = () => {
	const productFilterForm = useProductFilterForm();

	return <ProductFilterBar keyword={productFilterForm.keyword} />;
};
```

**Correct 2 (한 화면만 쓰는 동안은 화면 안에 그대로 둡니다):**

```tsx
// page/products/products-page.tsx
export const ProductsPage = () => {
	const [keyword, setKeyword] = useState("");
	const [categoryId, setCategoryId] = useState<string>();

	return (
		<ProductFilterBar
			keyword={keyword}
			categoryId={categoryId}
			onKeywordChange={setKeyword}
			onCategoryIdChange={setCategoryId}
		/>
	);
};
```

**Correct (두 화면이 같은 흐름을 부르게 된 뒤에 공용화합니다):**

```ts
export const useProductEditor = () => {
	const form = useForm<ProductEditorFormValues>();
	const [submitErrorMessage, setSubmitErrorMessage] = useState<string | null>(null);

	const mutationProductSave = useProductSave({
		mutation: {
			onError: (error, _variables, _onMutateResult, _context) => {
				setSubmitErrorMessage(formatSubmitErrorMessage(error));
			},
		},
	});

	return {form, mutationProductSave, submitErrorMessage};
};
```

**Correct (여러 보조 함수로 나누지 않고 한 함수 안에 둡니다):**

```ts
// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 저장 요청 생성
//
// @desc        양식에 입력된 값으로 상품 저장 요청의 본문을 생성하여 반환합니다.
// @constraint  앞뒤에 공백이 있는 값은 서버에서 거부됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildProductSaveRequest = (formValues: ProductFormValues) => ({
	categoryId: formValues.categoryId,
	description: formValues.description.trim(),
	name: formValues.name.trim(),
});
```
