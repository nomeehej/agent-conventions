---
layer: brief
checkedBy: `check.ts --rule 3.6`(DOM 요소의 `style`에 적은 객체, 테스트와 story 파일 제외)
---

# 인라인 `style` 사용 제한

시각 속성은 `style={{…}}`이 아니라 스타일시트에 두고, 화면마다 다른 값은 수정자로 전합니다.
가상 스크롤 위치나 드래그 좌표처럼 실행해야 아는 수치만 CSS 변수를 `style`로 넘기고, 속성 선언은 스타일시트에 둡니다.

인라인 선언은 클래스보다 우선순위가 높고 CSS 검색에 나타나지 않습니다.
인라인 선언에서는 `:hover`, `@media`, `@container`도 쓸 수 없습니다.

| 값 | 전달 방법 |
| --- | --- |
| 화면마다 달라지는 값 | 수정자 클래스로 전달합니다. 주입 위치는 3.4를 따릅니다 |
| 실행 중 계산해야 알 수 있는 수치 | 값마다 CSS 변수를 `style`로 넘기고 실제 속성 선언은 스타일시트에 둡니다 |

두 번째 행만 예외입니다.
가상 스크롤 위치, 드래그 좌표, 측정한 높이처럼 스타일시트에 미리 적을 수 없는 수치가 여기에 해당합니다.
변수가 없을 때 쓰는 대체값은 5.1을 따릅니다.
`style`을 쓰는지는 리뷰에서 확인합니다.
래퍼가 `HTMLAttributes`를 `extends`하면 `style`도 열리기 때문입니다.

참고: [React 문서: style은 동적 스타일에만 씁니다](https://react.dev/reference/react-dom/components/common),
[MDN: 인라인 스타일은 항상 우선합니다](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Specificity),
[MUI 문서: 동적 값의 CSS 변수 전달](https://mui.com/material-ui/customization/how-to-customize/#dynamic-overrides).

**Incorrect 1 (인라인으로 꾸밉니다):**

```tsx
<section className={clsx("ordersPage__summary")} style={{marginTop: 16, color: isCritical ? "#c00" : undefined}}>
	{summaryText}
</section>
```

**Correct 1 (스타일시트에 두고 수정자로 가릅니다):**

```tsx
<section className={clsx("ordersPage__summary", isCritical && "ordersPage__summary--critical")}>
	{summaryText}
</section>
```

**Correct (인라인으로 적던 선언을 스타일시트에 둡니다):**

```css
.ordersPage__summary {
	margin-block-start: 16px;
}

.ordersPage__summary--critical {
	color: var(--app-color-text-danger);
}
```

**Correct (실행 중에만 정해지는 수치를 CSS 변수로 넘깁니다):**

```tsx
// -----------------------------------------------------------------------------------------------------------------------------------------
// 가상 목록의 행
//
// @exception  React.CSSProperties에는 CSS 변수의 키가 정의되어 있지 않으므로, 타입을 단언합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
<div
	className={clsx("ordersPage__virtualRow")}
	style={{"--ordersPage-rowOffset": `${rowOffset}px`} as CSSProperties}
/>
```

```css
.ordersPage__virtualRow {
	position: absolute;
	transform: translateY(var(--ordersPage-rowOffset, 0));
}
```
