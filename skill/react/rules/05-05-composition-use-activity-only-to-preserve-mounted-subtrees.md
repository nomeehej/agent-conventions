---
layer: full
readWhen: `<Activity>`를 쓰거나 뺄 때
---

# 상태 보존을 위한 `Activity` 사용 기준

기본은 조건부 렌더링입니다.
`<Activity>`(React `19.2` 이상)는 다시 보일 때 하위 트리의 상태를 보존해야 할 때만 씁니다.

기본은 조건부 렌더링입니다.
`<Activity>`는 React `19.2` 이상이고 다시 보일 때 하위 트리의 상태를 보존해야 하는 경우에만 씁니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"React 19.2<br>이상인가?"} -- 예 --> q2{"다시 보일 때 하위 트리<br>상태를 보존해야 하는가?"} -- 예 --> r2("Activity 로 숨기기")
	q1 -- 아니요 --> r1("조건부 렌더링")
	q2 -- 아니요 --> r1
```

| 상황 | 처리 |
| --- | --- |
| 편집 취소 뒤 폼처럼 상태와 DOM을 초기화해야 함 | 조건부 렌더링을 유지합니다 |
| 구독 해제나 접근성이 목적임 | `<Activity>`를 선택하는 근거로 삼지 않습니다. 두 방식의 차이가 아니기 때문입니다 |
| 이펙트 정리와 재설치가 반복됨 | 상태가 남아 있어도 정상 동작하도록 작성합니다 |
| 동영상 재생 등 DOM 자체 동작을 멈춰야 함 | 이펙트 정리에서 직접 멈춥니다. DOM 보존으로 계속될 수 있기 때문입니다 |
| 하위 트리가 무거움 | 습관적으로 보존하지 않습니다. 숨겨도 업데이트 시 렌더되기 때문입니다 |

## 두 방식의 차이

| 비교 항목 | 조건부 렌더링으로 제거 | `<Activity mode="hidden">` |
| --- | --- | --- |
| 상태와 DOM | 버립니다 | 보존합니다 |
| 이펙트 | 정리하고 다시 마운트할 때 설치합니다 | 숨길 때 정리하고 다시 보일 때 설치합니다 |
| 숨긴 동안 렌더 | 없습니다 | 업데이트가 생기면 낮은 우선순위로 렌더합니다 |
| 접근성 트리 | 빠집니다 | `display: none`이 적용되어 빠집니다 |

참고: [React 문서: Activity로 숨긴 컴포넌트의 상태
복원](https://react.dev/reference/react/Activity#restoring-the-state-of-hidden-components),
[React 문서: Activity로 숨긴 컴포넌트의 이펙트
문제](https://react.dev/reference/react/Activity#my-hidden-components-have-unwanted-side-effects).

**Incorrect 1 (초기화해야 할 폼을 숨겨 상태를 보존합니다):**

```tsx
// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 편집의 화면 구성
//
// @constraint  편집을 취소하고 다시 시작한 경우, 입력란은 비어 있어야 합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
return (
	<Fragment>
		<Activity mode={isEditing ? "visible" : "hidden"}>
			<ProductEditorForm />
		</Activity>
		<Activity mode={isEditing ? "hidden" : "visible"}>
			<ProductPreviewPane />
		</Activity>
	</Fragment>
);
```

**Correct 1 (폼 초기화가 필요하면 조건부 렌더링을 유지합니다):**

```tsx
// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 편집의 화면 구성
//
// @constraint  편집을 취소하고 다시 시작한 경우, 입력란은 비어 있어야 합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
return (
	<Fragment>
		{isEditing && <ProductEditorForm />}
		{!isEditing && <ProductPreviewPane />}
	</Fragment>
);
```

**Incorrect 2 (다시 보여 줄 때 필요한 상태를 조건부 렌더링으로 잃습니다):**

```tsx
// page/products/product-sidebar.tsx
export const ProductSidebar = () => {
	const [expandedItems, setExpandedItems] = useState<string[]>([]);

	return <Tree expandedItems={expandedItems} onExpandedItemsChange={setExpandedItems} />;
};
```

```tsx
// page/products/products-page.tsx
return isSidebarOpen && <ProductSidebar />;
```

**Correct 2 (다시 보여 줄 때 하위 트리 상태를 보존해야 할 때만 씁니다):**

```tsx
// page/products/product-sidebar.tsx
export const ProductSidebar = () => {
	const [expandedItems, setExpandedItems] = useState<string[]>([]);

	return <Tree expandedItems={expandedItems} onExpandedItemsChange={setExpandedItems} />;
};
```

```tsx
// page/products/products-page.tsx
return (
	<Activity mode={isSidebarOpen ? "visible" : "hidden"}>
		<ProductSidebar />
	</Activity>
);
```
