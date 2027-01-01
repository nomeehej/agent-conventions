---
layer: full
readWhen: 전역 움직임 감소 블록을 만들거나 예외를 둘 때
checkedBy: Stylelint(이름, `!important`)
---

# `@keyframes` 이름의 소유자 표시와 움직임 감소 설정 처리

`@keyframes` 이름은 `productsPage__fadeIn` 같은 `블록__동작`이고, 시간과 이징은 토큰이며 `transform`, `opacity`를
움직입니다.
움직임 감소는 전역 스타일시트 한 곳에서 `animation`, `transition`을 `0.01ms`, 지연 `0s`로 줄이고 컴포넌트 파일에서
되살리지 않으며, `!important`는 전역 스타일시트에만 씁니다.
요소의 완료를 `transitionend`에만 맡기지 않습니다.

## 이름과 토큰

일반 CSS의 `@keyframes`는 파일로 격리되지 않습니다.
같은 이름이 있으면 문서 순서상 뒤의 정의가 적용됩니다.

| 이름과 토큰 | 작성 기준 |
| --- | --- |
| `@keyframes` 이름 | `<블록 이름>__<동작>`으로 씁니다. 예: `productsPage__fadeIn` |
| 지속 시간과 이징 | 한 파일에서 한 번만 써도 토큰으로 둡니다. 예: `var(--app-motion-duration-fast)` |

지속 시간과 이징 토큰은 5.2의 예외입니다.

## 도구 설정과 속성

| 도구 설정과 속성 선택 | 기준 |
| --- | --- |
| 이름 검사 | `stylelint-config-standard`의 kebab-case 기본값을 `keyframes-name-pattern`으로 바꿉니다 |
| 애니메이션 속성 | `transform`과 `opacity`를 씁니다. `width`나 `top`은 매 프레임 레이아웃을 다시 계산합니다 |

## 움직임 감소 처리

**움직임 감소 요청이 오면 기본으로 전역에서 `animation`과 `transition`을 함께 차단합니다.**

| 전역 처리 | 기준과 예외 |
| --- | --- |
| 차단 범위 | 위치 이동만 끄지 않습니다. 색이나 투명도 전환, 로딩 표시기처럼 움직임 자체가 정보인 것이 필요하면 전역 블록에서 해당 클래스를 예외로 적습니다 |
| 컴포넌트 파일 | 움직임을 되살리지 않습니다. `!important`는 전역 스타일시트에서만 허용합니다 |
| 지속 시간과 지연 | 지속 시간은 `0.01ms`, 지연은 `0s`로 줄여 이전 상태에서 기다리지 않게 합니다 |
| 완료 처리 | 전환 지속 시간과 지연이 모두 `0s`이면 `transitionend`가 발생하지 않습니다 |

취소되거나 제거된 요소의 완료를 이벤트에만 맡기지 않습니다.
`0.01ms`도 `transitionend` 발생을 보장하지 않기 때문입니다.

참고: [MDN: 같은 이름의 @keyframes](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@keyframes),
[web.dev: 부록, 모든 animation과 transition을 줄이는 CSS](https://web.dev/articles/prefers-reduced-motion),
[W3C: 2.3.3 Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html).

**Incorrect 1 (전역 이름을 겹치게 쓰고 시간을 직접 적습니다):**

```css
@keyframes fadeIn {
	from {
		opacity: 0;
	}
}

.productsPage__panel {
	animation: fadeIn 200ms ease-out;
}
```

**Correct 1 (소유자를 붙인 이름과 토큰을 씁니다):**

```css
@keyframes productsPage__fadeIn {
	from {
		opacity: 0;
	}
}

.productsPage__panel {
	animation: productsPage__fadeIn var(--app-motion-duration-fast) var(--app-motion-easing-out);
}
```

**Incorrect 2 (컴포넌트 파일마다 따로 끄고 지속 시간을 `0`으로 둡니다):**

```css
/* src/page/products/products-page.css */
@media (prefers-reduced-motion: reduce) {
	.productsPage__panel {
		animation-duration: 0s;
	}
}
```

**Correct 2 (전역 스타일시트에서 한 번 처리합니다):**

```css
/* src/style/motion.css */
@media (prefers-reduced-motion: reduce) {
	*,
	*::before,
	*::after {
		animation-duration: 0.01ms !important;
		animation-delay: 0s !important;
		animation-iteration-count: 1 !important;
		transition-duration: 0.01ms !important;
		transition-delay: 0s !important;
		scroll-behavior: auto !important;
	}
}
```
