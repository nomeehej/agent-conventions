---
layer: brief
checkedBy: Stylelint(범위 표기), `check.ts --rule 6.2`(너비, 방향, 차례)
---

# 데스크톱 퍼스트 브레이크포인트 세 값

기본 선언은 `1440px` 이상 화면에 맞추고 좁아질 때만 `(width < 1440px)`, `(width < 1024px)`, `(width < 640px)`의 차례로
덮어씁니다.
숫자는 이 셋만 범위 표기로 쓰고 `>=`, `max-width`와 섞지 않으며, MUI 테마의 `breakpoints.values`도 같게 맞춥니다.

## 구성

| 조건 | 대상 |
| --- | --- |
| `(width < 1440px)` | 좁은 데스크톱 |
| `(width < 1024px)` | 가로 태블릿, 좁은 노트북 |
| `(width < 640px)` | 세로 태블릿 아래 |

숫자는 이 셋만 씁니다.
MUI 테마를 쓰면 `createTheme`의 `breakpoints.values`를 같은 세 값으로 맞춥니다.
좁은 화면에서 여러 조건이 함께 맞으면 뒤의 좁은 조건이 앞의 넓은 조건을 덮습니다.
브레이크포인트 세 값은 토큰으로 만들지 않습니다.
`@media` 조건에는 `var()`를 쓸 수 없기 때문입니다.

## 범위 표기

**조건은 범위 표기**로 씁니다.
`max-width: 1024px`과 `min-width: 1024px`은 경계를 함께 포함합니다.
반면 `<`와 `>=`는 같은 경계를 소수 보정 없이 나눕니다.
블록 위치는 6.1을 따릅니다.

참고: [MDN: 미디어 쿼리 범위 문법](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Using),
[stylelint media-feature-range-notation](https://stylelint.io/user-guide/rules/media-feature-range-notation/),
[MUI 문서: 브레이크포인트 값 바꾸기](https://mui.com/material-ui/customization/breakpoints/#custom-breakpoints).

**Incorrect 1 (기본 선언을 중간 폭에 맞추고 넓고 좁은 방향을 함께 씁니다):**

```css
.productsPage__layout {
	display: grid;
	grid-template-columns: 220px 1fr;
}

@media (width >= 1440px) {
	.productsPage__layout {
		grid-template-columns: 280px 1fr;
	}
}

@media (width < 1024px) {
	.productsPage__layout {
		grid-template-columns: 1fr;
	}
}
```

**Correct 1 (기본 선언은 가장 넓은 화면에 맞추고 좁아질 때만 덮어씁니다):**

```css
.productsPage__layout {
	display: grid;
	grid-template-columns: 280px 1fr;
}

@media (width < 1440px) {
	.productsPage__layout {
		grid-template-columns: 220px 1fr;
	}
}

@media (width < 1024px) {
	.productsPage__layout {
		grid-template-columns: 1fr;
	}
}
```

**Incorrect 2 (`max-width`를 소수로 보정하고 좁은 쪽부터 씁니다):**

```css
@media (max-width: 639.98px) {
	.productsPage__layout {
		padding: 12px;
	}
}

@media (max-width: 1023.98px) {
	.productsPage__layout {
		padding: 20px;
	}
}
```

**Correct 2 (범위 표기로 적고 넓은 쪽부터 좁혀 갑니다):**

```css
@media (width < 1024px) {
	.productsPage__layout {
		padding: 20px;
	}
}

@media (width < 640px) {
	.productsPage__layout {
		padding: 12px;
	}
}
```
