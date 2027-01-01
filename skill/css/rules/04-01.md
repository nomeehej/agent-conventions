---
layer: brief
checkedBy: Stylelint(중첩의 깊이, `&`로 시작)
---

# 선택자 중첩의 한 겹 제한

중첩 블록은 한 겹만 열고 그 선택자는 `&`로 시작하며 `&`는 한 번만 씁니다(at-rule 블록은 세지 않음).
더 깊은 경로는 `&:hover .productsPage__sortIcon::before`처럼 같은 줄에 이어 씁니다.

두 겹 이상 중첩하면 `.card__root .card__list .card__item` 같은 경로가 여러 블록에 흩어지기 때문입니다.
중첩 깊이는 `{}`로 셉니다.
`@media`, `@supports`, `@container` 같은 at-rule 블록은 제외합니다.

| 작성 위치 | 방법 |
| --- | --- |
| 중첩 블록의 선택자 | 항상 `&`로 시작합니다 |
| 그 블록이 소유한 요소의 조건이나 가상 요소 | `&:hover`, `&::before`처럼 씁니다 |
| 다른 요소로 이어지는 경로 | `&`를 다시 열지 않고 같은 선택자 줄에 이어 씁니다 |
| `.productsPage__sortIcon` 자신의 `::before` | `.productsPage__sortIcon { &::before { } }`로 씁니다 |
| `.productsPage__sortButton`의 hover에 반응하는 `.productsPage__sortIcon::before` | `.productsPage__sortButton { &:hover .productsPage__sortIcon::before { } }`로 씁니다 |

기계 검사는 `max-nesting-depth: 1`입니다.
최상위는 0겹이고 검사는 블록마다 따로 봅니다.
`&` 없이 시작하면 표기에 따라 검사 결과가 달라집니다.
자손 선택자가 별도 겹처럼 읽히기 때문입니다.

참고: [BEM 문서: 중첩 선택자는 최소로 씁니다](https://bem.info/en/methodology/css/#nested-selectors),
[stylelint max-nesting-depth](https://stylelint.io/user-guide/rules/max-nesting-depth/).

**Incorrect 1 (다른 요소의 가상 요소를 `&`로 다시 엽니다):**

```css
.productsPage__sortButton {
	&:hover .productsPage__sortIcon {
		&::before {
			border-color: #9fadc7;
		}
	}
}
```

**Correct 1 (`&`는 한 번만 쓰고 그다음 경로는 같은 줄에 이어 씁니다):**

```css
.productsPage__sortIcon {
	&::before {
		border: 2px solid #ced4da;
	}
}

.productsPage__sortButton {
	&.MuiButtonBase-root {
		display: inline-flex;
	}

	&:hover .productsPage__sortIcon::before {
		border-color: #9fadc7;
	}
}
```

**Incorrect 2 (중첩을 두 겹 이상 열어 실제 선택자를 숨깁니다):**

```css
.productsPage__sortButton {
	&.MuiButtonBase-root {
		&:hover {
			.productsPage__sortIcon {
				border-color: #9fadc7;
			}
		}
	}
}
```

**Correct 2 (외부 라이브러리 경로도 깊이와 무관하게 한 줄로 씁니다):**

```css
.orderTable__root {
	& .MuiTableHead-root > .MuiTableRow-root > .MuiTableCell-root {
		border-bottom: 2px solid #d9d9d9;
	}
}
```
