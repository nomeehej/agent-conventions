# Group Breakpoints at the Bottom of the File

**Impact: MEDIUM (각 브레이크포인트에서 달라지는 스타일을 한 블록에서 확인합니다)**

브레이크포인트 재선언은 파일 맨 아래 `@media` 블록에 모으고 클래스 블록 안에 중첩하지 않습니다.
같은 폭에서 툴바, 패널, 사이드바가 어떻게 달라지는지 한 블록에서 읽도록 합니다.
조건 방향과 값은 `layout-write-breakpoints-desktop-first`를 따릅니다.

| 반복되거나 별도로 판단할 것 | 처리 |
| --- | --- |
| 같은 `@media` 블록이 여러 파일에 반복됨 | 각 파일 아래에 그대로 둡니다. 반복을 없애려고 컴포넌트를 새로 만들지 않습니다 |
| 조건 숫자만 같고 역할은 다름 | 컴포넌트를 합치지 않습니다 |
| 브레이크포인트 없이 배치할 수 있음 | `layout-reach-for-intrinsic-sizing-before-breakpoints` 규칙을 먼저 적용합니다 |
| `prefers-color-scheme` 테마 조건 | 이 규칙의 대상이 아닙니다 |

테마 조건은 `values-switch-themes-by-changing-token-values`에 따라 토큰 파일의 최상위 `@media`에 둡니다.

참고: [BEM 문서: DRY는 기능이 같은 컴포넌트에만 적용합니다](https://bem.info/en/methodology/css/#dry),
[Sandi Metz: 잘못된 추상화](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction).

**Incorrect 1 (브레이크포인트를 클래스 블록 안에 중첩해 흩어 놓습니다):**

```css
.productsPage__toolbar {
	display: flex;
	gap: 24px;

	@media (width < 1024px) {
		flex-direction: column;
	}
}

.productsPage__layout {
	display: grid;
	grid-template-columns: 280px 1fr;

	@media (width < 1024px) {
		grid-template-columns: 1fr;
	}
}
```

**Correct 1 (선언은 위에 두고 브레이크포인트는 파일 아래 한곳에 모읍니다):**

```css
.productsPage__toolbar {
	display: flex;
	gap: 24px;
}

.productsPage__layout {
	display: grid;
	grid-template-columns: 280px 1fr;
}

@media (width < 1024px) {
	.productsPage__toolbar {
		flex-direction: column;
	}

	.productsPage__layout {
		grid-template-columns: 1fr;
	}
}
```

> 나머지 예시와 예외는 [full rule](../rules/06-01-layout-group-breakpoints-at-the-file-bottom.md)에 있습니다.
