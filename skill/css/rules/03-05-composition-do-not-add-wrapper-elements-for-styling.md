---
layer: brief
---

# 스타일용 래퍼 요소 추가 제한

스타일을 주려고 래퍼 요소를 추가하지 않고, 우리 컴포넌트는 `className`을 받도록 고칩니다.
`className`을 받지 않는 외부 컴포넌트에만 마지막 수단으로 역할 이름의 래퍼를 두고 상자에 `@exception`을 적습니다.
로딩 대체 화면과 내용을 함께 감싸는 컨테이너는 6.3을 따릅니다.

래퍼를 넣으면 부모의 `flex`나 `grid` 아이템이 바뀝니다.
그러면 내부의 `flex`, `grid-area`, 정렬이 부모 레이아웃에 적용되지 않습니다.

```mermaid
flowchart LR
	q1{"우리가 만든<br>컴포넌트인가?"} -- 예 --> r1("className을 받도록 고침")
	q1 -- 아니요 --> r2("마지막 수단으로 래퍼<br>역할 이름과 상자의 @exception")
```

역할 없는 래퍼는 1.3이 요구하는 이름도 지을 수 없습니다.
로딩 대체 화면과 실제 내용이 같은 자리를 쓰도록 둘을 함께 감싸는 컨테이너는 이 규칙의 대상이 아닙니다.
이 컨테이너는 6.3을 따릅니다.

참고: [BEM FAQ: 추상 래퍼 블록을 만들지 않는 이유](https://bem.info/en/methodology/faq/#why-not-create-wrapper-blocks),
[BEM 문서: HTML 래퍼 대신 믹스나 요소로 배치합니다](https://bem.info/en/methodology/css/#how-do-i-make-an-html-wrapper),
[MDN: 플렉스 아이템](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout/Basic_concepts).

**Incorrect 1 (역할 없는 이름의 래퍼를 늘립니다):**

```tsx
<div className={clsx("ordersPage__box")}>
	<div className={clsx("ordersPage__inner")}>
		<LegacyDatePicker value={value} onChange={handleDatePickerChange} />
	</div>
</div>
```

**Correct 1 (외부 라이브러리가 `className`을 받지 않으면 역할 이름을 붙여 감쌉니다):**

```tsx
// -----------------------------------------------------------------------------------------------------------------------------------------
// 날짜 입력의 래퍼
//
// @exception  LegacyDatePicker에는 className을 전달할 수 없으므로, 배치에 필요한 래퍼를 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
<div className={clsx("ordersPage__dateField")}>
	<LegacyDatePicker value={value} onChange={handleDatePickerChange} />
</div>
```

**Incorrect 2 (래퍼 `div`로 최상위 스타일을 우회합니다):**

```tsx
<div className={clsx("ordersPage__collapseWrap")}>
	<Collapse>
		<OrderFilterFields />
	</Collapse>
</div>
```

```css
.ordersPage__collapseWrap {
	margin-block-end: 16px;
}
```

**Correct 2 (래퍼를 걷고 컴포넌트에 자기 클래스를 넘깁니다):**

```tsx
<Collapse className={clsx("ordersPage__collapse")}>
	<OrderFilterFields />
</Collapse>
```

```css
.ordersPage__collapse {
	margin-block-end: 16px;
}
```

**Correct (`className`을 받지 않던 우리 컴포넌트에 계약을 더합니다):**

```tsx
export interface CollapseProps {
	className?: string;
	children: ReactNode;
}

export const Collapse = (props: CollapseProps) => (
		<div className={clsx("collapse__root", props.className)}>{props.children}</div>
	);
```
