# Write Breakpoints Desktop First

**Impact: MEDIUM (넓은 화면부터 좁은 화면 순서로 덮어쓰고 프로젝트 전체에서 세 기준 폭을 공유합니다)**

### 기준 폭 세 값

기본 선언은 `1440px` 이상인 가장 넓은 화면을 기준으로 하고 좁아질 때만 덮어씁니다.
브레이크포인트는 아래 순서로 씁니다.
`(width >= ...)` 방향과는 섞지 않습니다.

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

### 범위 표기

**조건은 범위 표기**로 씁니다.
`max-width: 1024px`과 `min-width: 1024px`은 경계를 함께 포함합니다.
반면 `<`와 `>=`는 같은 경계를 소수 보정 없이 나눕니다.
블록 위치는 `layout-group-breakpoints-at-the-file-bottom`을 따릅니다.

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

> 나머지 예시와 예외는 [full rule](../rules/06-02-layout-write-breakpoints-desktop-first.md)에 있습니다.
