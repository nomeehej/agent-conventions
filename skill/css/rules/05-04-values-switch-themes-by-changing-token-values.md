---
layer: brief
checkedBy: `check.ts --rule 5.4`(토큰 파일 밖의 분기, 분기의 순서, `color-scheme`)
---

# 토큰 값만 바꾸는 테마 전환

테마는 토큰 파일에서 값만 바꾸고 컴포넌트 CSS에는 `prefers-color-scheme`, `[data-theme]` 분기를 두지 않습니다.
시스템 설정의 `@media` 뒤에 `:root[data-theme]` 블록을 두고 `color-scheme`을 선언하며, 색과 `box-shadow`는 테마마다
값을 정합니다.
다크 모드를 지원하지 않기로 했으면 일부 화면에만 넣지 않습니다.

```mermaid
flowchart LR
	t1(":root 기본값") --> t2("@media<br>prefers-color-scheme") --> t3(":root[data-theme]")
```

| 테마 조건이나 값 | 처리 |
| --- | --- |
| 시스템 테마 | 토큰 파일의 `@media (prefers-color-scheme)`에서 `:root` 값을 바꿉니다 |
| 사용자가 정한 테마 | `[data-theme]` 블록을 시스템 조건 뒤에 둡니다. 뒤에 오고 명시도도 높은 선택자가 시스템 설정을 덮습니다 |
| 같은 팔레트를 두 번 선언함 | 토큰 파일 안에서는 허용합니다. 값의 출처가 그 파일 하나입니다 |
| 스크롤바, 폼 컨트롤, 기본 배경 | 브라우저 UI도 따르도록 `color-scheme`을 선언합니다 |
| 색과 `box-shadow` | 테마마다 토큰 값을 정합니다. 한 파일에서만 써도 토큰으로 둡니다 |
| 다크 모드를 지원하지 않기로 함 | `prefers-color-scheme`을 쓰지 않습니다. 일부 화면에만 적용하지 않습니다 |

그림자도 테마별로 조정합니다.
어두운 배경에서는 검은 그림자가 보이지 않기 때문입니다.
색과 그림자 토큰화는 5.2의 한 파일 예외보다 우선합니다.
토큰 이름은 5.5를 따릅니다.

참고: [web.dev: 다크 모드 스타일시트 구조](https://web.dev/articles/prefers-color-scheme#stylesheet_architecture),
[MDN: color-scheme](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/color-scheme).

**Incorrect 1 (컴포넌트 파일에서 테마를 분기합니다):**

```css
/* src/page/products/products-page.css */
.productsPage__panel {
	background-color: var(--app-color-surface);

	@media (prefers-color-scheme: dark) {
		background-color: #1f2225;
	}
}
```

**Correct 1 (컴포넌트는 토큰만 씁니다):**

```css
/* src/page/products/products-page.css */
.productsPage__panel {
	background-color: var(--app-color-surface);
	color: var(--app-color-text-primary);
	border: 1px solid var(--app-color-border);
	box-shadow: var(--app-shadow-panel);
}
```

**Incorrect 2 (그림자를 직접 적어 어두운 배경에서 사라집니다):**

```css
/* src/page/products/products-page.css */
.productsPage__panel {
	box-shadow: 0 1px 3px rgb(0 0 0 / 12%);
}
```

**Correct 2 (토큰 파일에서 값을 바꾸고 사용자 테마를 시스템 설정보다 우선합니다):**

```css
/* src/style/token.css */

/* -------------------------------------------------------------------------------------------------------------------------------------- */
/* 테마의 토큰                                                                                                                            */
/*                                                                                                                                        */
/* @constraint  data-theme이 지정된 경우, 시스템 설정 대신 지정된 테마가 적용됩니다.                                                      */
/* -------------------------------------------------------------------------------------------------------------------------------------- */
:root {
	color-scheme: light;

	--app-color-surface: #fff;
	--app-color-text-primary: #212529;
	--app-color-border: #dee2e6;
	--app-shadow-panel: 0 1px 3px rgb(0 0 0 / 12%);
}

@media (prefers-color-scheme: dark) {
	:root {
		color-scheme: dark;

		--app-color-surface: #1f2225;
		--app-color-text-primary: #e9ecef;
		--app-color-border: #3a3f44;
		--app-shadow-panel: 0 1px 3px rgb(0 0 0 / 60%);
	}
}

:root[data-theme="light"] {
	color-scheme: light;

	--app-color-surface: #fff;
	--app-color-text-primary: #212529;
	--app-color-border: #dee2e6;
	--app-shadow-panel: 0 1px 3px rgb(0 0 0 / 12%);
}

:root[data-theme="dark"] {
	color-scheme: dark;

	--app-color-surface: #1f2225;
	--app-color-text-primary: #e9ecef;
	--app-color-border: #3a3f44;
	--app-shadow-panel: 0 1px 3px rgb(0 0 0 / 60%);
}
```
