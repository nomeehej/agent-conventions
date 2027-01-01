---
layer: brief
---

# 공용 컴포넌트의 모드별 불리언 프롭 제한

공용 컴포넌트의 서로 배타적인 모드는 불리언 조합 대신 변형이나 합성으로 나누고, `disabled` 같은 독립 상태는 둡니다.

여러 파일, 레이어에서 재사용하는 공용 `ui`, `widget`은 모드별 불리언 조합 대신 구조를 드러냅니다.
`isCompact`, `isEditing`, `showSearch`가 늘어나면 가능한 조합과 JSX, 스타일 분기도 함께 늘어납니다.

| 조건 | 판정 |
| --- | --- |
| 서로 조합해야 모양이 정해지는 불리언을 함께 받음(`isCompact`와 `isEditing`처럼) | 변형 또는 합성 컴포넌트로 구조를 다시 선택합니다 |
| 상태가 아닌 모드 불리언을 JSX 분기와 클래스 조건에 함께 사용함 | 변형 또는 합성 컴포넌트로 구조를 다시 선택합니다 |
| `disabled`, `checked`, `selected`, `open`처럼 독립 상태를 나타내거나 `isLoading`, `fullWidth`처럼 다른 프롭과 조합해도 모양이 갈리지 않음 | 유지합니다. 불리언이라는 이유만으로 없애지 않습니다 |

불리언 개수가 아니라 서로 배타적인 모드를 조합으로 표현하는지 확인합니다.
공개 부품을 `.Root`처럼 묶는 형태는 4.1을 따릅니다.

참고: [Kyle Shevlin: 여러 불리언 프롭은 코드 냄새](https://kyleshevlin.com/multiple-boolean-props-are-a-code-smell/).

**Incorrect 1 (불리언 프롭 조합으로 공용 컴포넌트가 커지고 복잡해집니다):**

```tsx
// component/widget/product-toolbar/product-toolbar.tsx
export interface ProductToolbarProps {
	isCompact?: boolean;
	isEditing?: boolean;
	showSearch?: boolean;
}

export const ProductToolbar = (props: ProductToolbarProps) => {
	return (
		<header>
			{props.showSearch && <ProductSearchField />}
			{props.isEditing ? (
				<ProductEditActions compact={props.isCompact} />
			) : (
				<ProductBrowseActions compact={props.isCompact} />
			)}
		</header>
	);
};
```

**Correct 1 (모드마다 조합을 고정한 변형 컴포넌트를 둡니다):**

```tsx
// component/widget/product-browse-toolbar/product-browse-toolbar.tsx
import {ProductToolbar} from "@/component/widget/product-toolbar/product-toolbar";

export const ProductBrowseToolbar = () => (
		<ProductToolbar>
			<ProductSearchField />
			<ProductBrowseActions />
		</ProductToolbar>
	);
```

**Correct (변형이 조립하는 틀과 나머지 변형입니다):**

```tsx
// component/widget/product-toolbar/product-toolbar.tsx
export interface ProductToolbarProps {
	children: ReactNode;
}

export const ProductToolbar = (props: ProductToolbarProps) => <header className={clsx("productToolbar__root")}>{props.children}</header>;
```

```tsx
// component/widget/product-edit-toolbar/product-edit-toolbar.tsx
import {ProductToolbar} from "@/component/widget/product-toolbar/product-toolbar";

export const ProductEditToolbar = () => (
		<ProductToolbar>
			<ProductEditActions />
		</ProductToolbar>
	);
```
