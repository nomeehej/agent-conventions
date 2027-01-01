---
layer: brief
checkedBy: Stylelint(토큰 파일의 `app-` 접두사)
---

# 토큰의 쓰임 기반 이름

토큰 이름은 값이 아니라 쓰임으로 `--app-<종류>-<쓰임>`처럼 짓습니다: `--app-color-surface`, `--app-space-section`.
`--app-color-white`, `--app-space-16`은 쓰지 않습니다.

값이 바뀌어도 이름이 뜻을 유지해야 하기 때문입니다.

| 종류 | 예 |
| --- | --- |
| `color` | `--app-color-surface`, `--app-color-text-primary`, `--app-color-border` |
| `shadow` | `--app-shadow-panel` |
| `space` | `--app-space-inline`, `--app-space-section` |
| `radius` | `--app-radius-control` |
| `motion` | `--app-motion-duration-fast`, `--app-motion-easing-out` |
| `z-index` | `--app-z-index-sticky`. 층 이름은 5.3을 따릅니다 |

`app-` 접두사는 9.1의 `custom-property-pattern`이 검사합니다.
토큰화 대상은 5.2,
테마별 값은 5.4가 정합니다.

참고: [Adobe Spectrum: 의미 토큰](https://spectrum.adobe.com/page/design-tokens/#size-s-semantic-tokens),
[web.dev: `--accent-color`로 쓰임을 이름에 담기](https://web.dev/articles/prefers-color-scheme#stylesheet_architecture).

**Incorrect 1 (값으로 이름을 짓습니다):**

```css
/* src/style/token.css */
:root {
	--app-color-white: #fff;
	--app-color-gray-100: #f1f3f5;
	--app-space-16: 16px;
}

/* src/page/products/products-page.css */
.productsPage__panel {
	background-color: var(--app-color-white);
	padding: var(--app-space-16);
}
```

**Correct 1 (쓰임으로 이름을 짓습니다):**

```css
/* src/style/token.css */
:root {
	--app-color-surface: #fff;
	--app-color-surface-muted: #f1f3f5;
	--app-space-section: 16px;
}

/* src/page/products/products-page.css */
.productsPage__panel {
	background-color: var(--app-color-surface);
	padding: var(--app-space-section);
}
```
