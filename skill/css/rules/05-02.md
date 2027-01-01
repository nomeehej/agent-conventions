---
layer: full
readWhen: 상태를 전하려고 변수를 만들려 하거나 값을 둘 곳이 애매할 때
checkedBy: Stylelint(지역 변수의 선언)
---

# 여러 파일이 쓰는 값의 전역 토큰화

여러 파일이 쓰는 값은 전역 토큰으로 두고 한 파일의 값은 그대로 적으며, 실행 중에 계산한 수치를 TSX에서 넘기는 경우
말고는 지역 변수를 만들지 않습니다.
`z-index` 층, 움직임의 시간과 이징은 한 번만 써도, 테마를 켠 프로젝트의 색과 그림자는 한 파일에서만 써도 토큰입니다.

값을 둘 자리는 **파일 경계**로 판정하고 아래 예외를 함께 확인합니다.

```mermaid
flowchart LR
	q1{"여러 파일에서<br>쓰는 값인가?"} -- 아니요 --> q2{"테마 색, 그림자,<br>z-index, 움직임 값인가?"} -- 아니요 --> q3{"실행 중에만<br>계산하는 수치인가?"} -- 아니요 --> r4("선언 자리에 값 그대로")
	q1 -- 예 --> r1("전역 공통 토큰")
	q2 -- 예 --> r2("전역 공통 토큰")
	q3 -- 예 --> r3("지역 변수를<br>TSX에서 전달")
```

| 값의 범위나 역할 | 처리 |
| --- | --- |
| 여러 파일에서 사용함 | 기존 공통 토큰을 씁니다. 없으면 토큰 파일에 선언합니다 |
| 한 파일 안에서만 사용함 | 값을 그대로 둡니다 |
| 테마를 켠 프로젝트의 색과 그림자 | 한 파일에서만 써도 5.4에 따라 토큰으로 둡니다 |
| `z-index` 층, 움직임 지속 시간과 이징 | 한 번만 써도 토큰으로 둡니다. 앱 전체의 쌓임 순서와 움직임 리듬을 맞춥니다 |
| 실행 중에만 계산할 수 있는 수치 | 유일한 지역 변수 예외입니다. 3.6에 따라 TSX에서 전달합니다 |

그 밖의 **지역 변수는 만들지 않습니다.**
공통 토큰이 아니면 대체값이 필요합니다.
그러면 사용처의 값은 그대로 남고 참조만 늘어납니다.
조상 상태는 변수 대신 결합자 하나로 자손에 전달합니다.
결합자 범위는 4.6을 따릅니다.
층 목록은 5.3, 새 토큰 이름은 5.5가 정합니다.

참고: [Sandi Metz: 잘못된 추상화](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction),
[MDN: CSS 변수](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties).

**Incorrect 1 (한 파일 안 반복을 조상에 선언한 지역 변수로 감쌉니다):**

```css
.productsPage__root {
	--products-gap: 12px;
}

.productsPage__toolbar {
	gap: var(--products-gap, 12px);
}

.productsPage__footer {
	gap: var(--products-gap, 12px);
}
```

**Correct 1 (한 파일 안 반복은 값을 그대로 둡니다):**

```css
.productsPage__toolbar {
	gap: 12px;
}

.productsPage__footer {
	gap: 12px;
}
```

**Incorrect 2 (상태를 전달하려고 지역 변수를 만듭니다):**

```css
.productsPage__rowBadge {
	border-color: var(--products-row-accent);
}

.productsPage__row {
	--products-row-accent: transparent;

	&:hover {
		--products-row-accent: #1677ff;
	}
}
```

**Correct 2 (상태 전달은 지역 변수 없이 결합자 하나로 풉니다):**

```css
.productsPage__rowBadge {
	border: 1px solid transparent;
}

.productsPage__row {
	&:hover .productsPage__rowBadge {
		border-color: #1677ff;
	}
}
```

**Incorrect 3 (여러 파일이 쓰는 값을 각 파일에 하드코딩합니다):**

```css
/* products-page.css */
.productsPage__row {
	background: #f5f5f5;
}

/* product-detail-page.css */
.productDetailPage__row {
	background: #f5f5f5;
}
```

**Correct 3 (여러 파일이 쓰는 값은 전역 공통 토큰으로 둡니다):**

```css
/* src/style/token.css */
:root {
	--app-color-fill-muted: #f5f5f5;
}

/* products-page.css */
.productsPage__row {
	background: var(--app-color-fill-muted);
}

/* product-detail-page.css */
.productDetailPage__row {
	background: var(--app-color-fill-muted);
}
```
