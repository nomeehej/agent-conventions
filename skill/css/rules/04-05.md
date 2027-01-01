---
layer: brief
checkedBy: Stylelint(`aria-*` 속성 선택자)
---

# DOM 상태의 가상 클래스와 앱 상태의 수정자 구분

브라우저의 상태(`:hover`, `:focus-visible`, `:disabled`, `:checked`, `:active`)는 가상 클래스로 쓰고 `--disabled`,
`--checked`로 복제하지 않습니다.
앱의 상태(selected, active, error, expanded)는 `aria-*`, `data-*` 선택자가 아니라 `--수정자`로 쓰며, `aria-disabled`만
있는 요소의 비활성 모습도 앱의 수정자를 씁니다.
라이브러리 DOM의 상태는 그 라이브러리의 클래스(`Mui-selected`)로 잡고, 마크업의 `aria-*`는 유지합니다.

앱이 `disabled`나 `checked`를 제어해도 같은 상태의 수정자를 추가하지 않습니다.

| 상태 | 스타일 표현 | 주의점 |
| --- | --- | --- |
| `hover`, `visited`, `focus-visible`, 네이티브 `disabled`와 `checked` | 해당 가상 클래스 | `--disabled`, `--checked`로 복제하지 않습니다 |
| 앱의 `selected`, `active`, `error`, `expanded`, `current` | `--수정자` 클래스 | `aria-*`, `data-*` 속성 선택자로 지정하지 않습니다 |
| 네이티브 `disabled`를 지원하지 않는 요소의 비활성 상태 | 접근성 속성과 앱 수정자 | `aria-disabled="true"`만으로 `:disabled`가 적용되지 않습니다. 실제 동작은 마크업과 이벤트 처리에서 막습니다 |
| 사용자가 요소를 누르는 동안의 상태 | `:active` | `:active`와 앱의 `--active`를 서로 바꾸지 않습니다. 뜻이 다르기 때문입니다 |

스타일 훅을 클래스 하나로 모으려고 `aria-*`, `data-*` 속성 선택자 대신 수정자 클래스를 씁니다.
클래스 이름은 CSS와 TSX에 같은 문자열로 남아 한 번의 검색으로 함께 찾습니다.
라이브러리가 그린 DOM의 상태는 그 라이브러리의 클래스(예: `Mui-selected`)로 잡습니다.
`aria-*`는 마크업에 유지합니다.
접근성 계약이기 때문입니다.
접근성 속성과 수정자가 함께 필요하면 같은 값에서 계산합니다.
가상 클래스의 위치는 4.6,
`:not()` 금지는 4.7을 따릅니다.

참고: [MUI 문서: 가상 클래스와 상태 클래스](https://mui.com/material-ui/customization/how-to-customize/#state-classes),
[MDN aria-disabled](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-disabled),
[MDN: :disabled](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:disabled).

**Incorrect 1 (앱이 정하는 상태를 `data-*` 속성 선택자로 잡습니다):**

```css
.productsPage__row {
	&[data-expanded="true"] {
		background: #f5f5f5;
	}
}
```

**Correct 1 (앱이 정하는 상태는 수정자 클래스로 씁니다):**

```css
.productsPage__row--expanded {
	background: #f5f5f5;
}
```

**Incorrect 2 (같은 상태를 속성과 수정자 두 표기로 씁니다):**

```css
.productsPage__card--selected {
	border-color: #1677ff;
}

.productsPage__card[aria-pressed="true"] {
	box-shadow: 0 0 0 1px #1677ff;
}
```

**Correct 2 (두 표기를 수정자 하나로 모읍니다):**

```css
.productsPage__card--selected {
	border-color: #1677ff;
	box-shadow: 0 0 0 1px #1677ff;
}
```

**Incorrect 3 (앱 상태를 속성 선택자로 잡고 DOM 상태를 수정자로 만듭니다):**

```tsx
<button
	type="button"
	aria-pressed={isSelected}
	className={clsx("productsPage__card", isDisabled && "productsPage__card--disabled")}
>
	{product.name}
</button>
```

```css
.productsPage__card {
	border: 1px solid #d9d9d9;

	&[aria-pressed="true"] {
		border-color: #1677ff;
	}
}

.productsPage__card--disabled {
	opacity: 0.5;
}
```

**Correct 3 (`aria-*`는 마크업에 두고 앱 상태는 수정자로, DOM 상태는 가상 클래스로 씁니다):**

```tsx
<button
	type="button"
	aria-pressed={isSelected}
	disabled={isDisabled}
	className={clsx("productsPage__card", isSelected && "productsPage__card--selected")}
>
	{product.name}
</button>
```

```css
.productsPage__card {
	border: 1px solid #d9d9d9;

	&:disabled {
		opacity: 0.5;
	}
}

.productsPage__card--selected {
	border-color: #1677ff;
}
```
