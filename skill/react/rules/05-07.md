---
layer: check
checkedBy: `check.ts --rule 5.7`
---

# `<>` 단축 문법 대신 `Fragment` 사용

`<>` 대신 `react`의 `<Fragment>`를 씁니다.

여러 요소를 감쌀 때는 `react`에서 가져온 `<Fragment>`를 쓰고 `<>`, `</>`는 쓰지 않습니다.
빈 `<>`가 Fragment라는 사실을 `<Fragment>`가 이름으로 드러냅니다.
목록에서 `key`가 필요해져도 `<Fragment key={…}>` 형태를 유지합니다.
`<>`를 강제하는 `biome`의 `style/useFragmentSyntax`는 켜지 않습니다.

참고: [React 문서: Fragment 목록과 `key`](https://react.dev/reference/react/Fragment#rendering-a-list-of-fragments).

**Incorrect 1 (`Fragment` 단축 문법을 씁니다):**

```tsx
export const ProductScreen = () => {
	return (
		<>
			<ProductFilterBar />
			<ProductTableSection />
		</>
	);
};
```

**Correct 1 (`Fragment`를 그대로 씁니다):**

```tsx
import {Fragment} from "react";

export const ProductScreen = () => (
	<Fragment>
		<ProductFilterBar />
		<ProductTableSection />
	</Fragment>
);
```

**Incorrect 2 (목록에서도 짧은 문법을 써서 `key`를 붙일 자리가 없습니다):**

```tsx
export const ProductListRows = (props: ProductListRowsProps) => {
	return props.products.map((product) => (
		<>
			<ProductListRow product={product} />
			<ProductListRowDivider />
		</>
	));
};
```

**Correct 2 (`key`가 필요해도 같은 형태를 씁니다):**

```tsx
import {Fragment} from "react";

export const ProductListRows = (props: ProductListRowsProps) => props.products.map((product) => (
	<Fragment key={product.id}>
		<ProductListRow product={product} />
		<ProductListRowDivider />
	</Fragment>
));
```
