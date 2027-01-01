---
layer: brief
checkedBy: Stylelint(묶은 선택자의 단독 재선언), `check.ts --rule 4.3`(`,`와 `:is()`의 묶음)
---

# 공통 선언을 위한 클래스 쉼표 묶음 금지

공통 선언을 위해 클래스를 `,`나 `:is()`로 묶지 않고, 중복되어도 각 블록에 모두 적습니다.
한 대상의 진입 조건이 여럿이어도 조건마다 블록을 엽니다.

각 클래스 블록에 선언을 모두 적으면 한 클래스의 스타일을 한 곳에서 읽습니다.

## 판단 기준

| 형태 | 처리 |
| --- | --- |
| 여러 클래스가 같은 선언을 씀 | 각 블록에 반복합니다. 목록을 따로 관리하지 않습니다 |
| 한 대상에 진입 조건이 여럿임 | 조건마다 블록을 엽니다. `,`나 `:is()`로 묶지 않습니다 |
| 값을 지역 변수로 빼서 공유함 | 5.2 규칙에 따라 금지합니다 |
| `@media`나 `@supports` 안에서 같은 클래스를 재선언함 | 이 규칙의 대상이 아닙니다 |
| 전역 스타일시트의 `*`, `*::before`, `*::after` 묶음 | 이 규칙의 대상이 아닙니다. 클래스가 아니기 때문입니다 |

## 기계 검사 범위

| 검사 대상 | 담당 |
| --- | --- |
| 쉼표 목록의 선택자를 아래에서 단독으로 다시 선언함 | `no-duplicate-selectors`의 `disallowInList` 옵션 |
| 중복 없이 쉼표나 `:is()`로 묶기만 함 | `check.ts --rule 4.3` |

참고: [BEM 문서: 그룹 선택자는 결합도를 높입니다](https://bem.info/en/methodology/css/#styling-groups-of-blocks),
[Carson Gross: Locality of Behaviour](https://htmx.org/essays/locality-of-behaviour/).

**Incorrect 1 (`,`로 공통 선언을 묶고 아래에서 일부만 다시 엽니다):**

```css
.productsPage__badge--draft,
.productsPage__badge--active,
.productsPage__badge--hidden {
	width: 24px;
	height: 24px;
}

.productsPage__badge--hidden {
	background: rgb(140 152 160 / 12%);
}
```

**Correct 1 (각 클래스에 자기 선언이 전부 있습니다):**

```css
.productsPage__badge--draft {
	width: 24px;
	height: 24px;
}

.productsPage__badge--active {
	width: 24px;
	height: 24px;
}

.productsPage__badge--hidden {
	width: 24px;
	height: 24px;
	background: rgb(140 152 160 / 12%);
}
```

**Incorrect 2 (한 대상의 진입 조건을 `,`로 나열합니다):**

```css
.productsPage__sortButton {
	&:hover .productsPage__sortIcon,
	&.Mui-focusVisible .productsPage__sortIcon {
		border-color: #9fadc7;
	}
}
```

**Correct 2 (진입 조건마다 블록을 따로 열고 선언을 그대로 씁니다):**

```css
.productsPage__sortButton {
	&:hover .productsPage__sortIcon {
		border-color: #9fadc7;
	}

	&.Mui-focusVisible .productsPage__sortIcon {
		border-color: #9fadc7;
	}
}
```
