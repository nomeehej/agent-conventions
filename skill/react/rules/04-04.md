---
layer: brief
---

# 정적 조립의 렌더 프롭 대신 `children` 사용

정적 조립은 렌더 프롭 대신 `children`으로 열고, 항목이나 상태를 자식에게 넘길 때만 렌더 프롭을 씁니다.

상태 없는 합성으로 충분한 공용 컴포넌트는 렌더 프롭보다 `children`을 우선합니다.

```mermaid
flowchart LR
	q1{"부모가 항목, 순번, 상태 같은<br>실행 문맥을 자식에게 넘기는가?"} -- 아니요 --> r1("children 과<br>네임스페이스 슬롯 부품")
	q1 -- 예 --> r2("renderHeader, renderFooter<br>같은 렌더 프롭")
```

같은 슬롯 계약을 둘 이상의 프롭이나 파일이 쓸 때만 타입에 이름을 붙입니다.
`<Owner>`는 그 계약을 소유한 컴포넌트 이름입니다.

| 별도 이름이 필요한 계약 | 이름 |
| --- | --- |
| `ReactNode` 값 | `<Owner>Slot` |
| 실행 문맥을 받아 `ReactNode`를 만드는 함수 | `<Owner>Renderer` |
| 한 번만 쓰는 익명 형태 | 접미사를 붙이려고 새 타입을 만들지 않습니다 |

참고: [React 문서: JSX를 children으로
넘기기](https://react.dev/learn/passing-props-to-a-component#passing-jsx-as-children).

**Incorrect 1 (정적인 구조를 렌더 프롭으로 조립합니다):**

```tsx
// component/ui/panel/panel.tsx
export interface PanelProps {
	renderHeader?: () => ReactNode;
	renderFooter?: () => ReactNode;
}

export const Panel = (props: PanelProps) => {
	return (
		<section className={clsx("panel__root")}>
			{props.renderHeader?.()}
			<ItemList />
			{props.renderFooter?.()}
		</section>
	);
};
```

**Correct 1 (틀 부품이 `children`으로 사용처가 넣을 자리를 엽니다):**

```tsx
// component/ui/panel/panel-root.tsx
import {clsx} from "clsx";

export interface PanelRootProps {
	children: ReactNode;
}

export const PanelRoot = (props: PanelRootProps) => <section className={clsx("panel__root")}>{props.children}</section>;
```

**Correct (진입 파일과 화면 조립을 파일마다 나눕니다):**

```tsx
// component/ui/panel/panel.tsx
import {PanelFooter} from "@/component/ui/panel/panel-footer";
import {PanelHeader} from "@/component/ui/panel/panel-header";
import {PanelRoot} from "@/component/ui/panel/panel-root";

export const Panel = {
	Root: PanelRoot,
	Header: PanelHeader,
	Footer: PanelFooter,
} as const;
```

```tsx
// page/products/products-page.tsx
import {Fragment} from "react";

import {Panel} from "@/component/ui/panel/panel";

export const ProductsPage = () => (
		<Fragment>
			<Panel.Root>
				<Panel.Header>
					<h2>제품</h2>
					<ProductSearchField />
				</Panel.Header>
				<ProductList />
				<Panel.Footer>
					<Pagination />
				</Panel.Footer>
			</Panel.Root>

			<Panel.Root>
				<Panel.Header>
					<h2>제품 등록</h2>
				</Panel.Header>
				<ProductCreateForm />
			</Panel.Root>
		</Fragment>
	);
```
