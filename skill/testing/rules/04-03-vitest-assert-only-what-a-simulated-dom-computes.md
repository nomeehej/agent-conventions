---
title: Assert Only What a Simulated DOM Computes
titleKo: 흉내 낸 DOM에서는 그 환경이 계산하는 결과만 단언합니다
impact: HIGH
impactDescription: 레이아웃과 CSS를 계산하지 않는 환경에서 화면이 깨져도 통과하는 단언을 막습니다
appliesWhen:
  - happy-dom이나 jsdom에서 실행하는 부품, 화면 테스트의 단언을 추가하거나 바꿀 때
  - 브라우저에서 실행하던 사례를 흉내 낸 DOM으로 옮길 때
tags: testing, vitest, dom
---

## Assert Only What a Simulated DOM Computes

**Impact: HIGH (레이아웃과 CSS를 계산하지 않는 환경에서 화면이 깨져도 통과하는 단언을 막습니다)**

happy-dom과 jsdom에서는 문서의 구조, 글, 속성, 이벤트 처리의 결과만 단언합니다.
두 환경은 레이아웃을 계산하지 않으므로 모양을 읽는 단언은 화면이 깨져도 통과합니다.

| 읽는 결과 | 흉내 낸 DOM의 답 | 확인하는 방법 |
| --- | --- | --- |
| 크기, 위치, 넘침, 줄바꿈 | 크기는 언제나 0입니다 | 브라우저 사례 |
| CSS 파일로 숨긴 요소, 계산된 스타일 | Vitest는 기본으로 CSS 파일을 빈 내용으로 바꿉니다. 숨긴 요소에도 `@testing-library/jest-dom`의 `toBeVisible`이 통과합니다 | 문서에 있는지, `hidden`과 `aria-*` 속성. 모양이 계약이면 브라우저 사례 |
| Tab 순서 | CSS 파일로 숨긴 요소도 순서에 듭니다 | 브라우저 사례 |
| `:focus-visible` | 마우스로 눌러도 참입니다 | 코드가 옮긴 포커스는 `document.activeElement`. 표시의 모양은 브라우저 사례 |
| 색 대비 | axe가 판정을 보류하고 위반으로 세지 않습니다 | 브라우저 사례 |
| canvas, 전환 효과의 끝, `IntersectionObserver`, `ResizeObserver` | 그리지 않고 알리지 않습니다. API가 없는 환경도 있습니다 | 브라우저 사례 |

글과 역할, `disabled`와 `checked`, 폼의 값, 클릭과 키의 처리, 주소의 값, 요청의 내용은 흉내 낸 DOM에서 확인합니다.

- 없는 API를 가짜로 채워 표의 결과를 단언하지 않습니다. 가짜가 돌려준 값을 확인하게 되기 때문입니다.
- Vitest의 `css` 옵션으로 CSS 파일을 읽게 해도 크기와 위치는 계산되지 않습니다.
- 브라우저로 보내는 사례에는 `scope-state-why-a-case-needs-a-browser`대로 까닭을 남깁니다.

참고: [jsdom 문서: 구현하지 않은 기능](https://github.com/jsdom/jsdom#unimplemented-parts-of-the-web-platform),
[Vitest 문서: css 옵션](https://vitest.dev/config/css),
[Vitest 문서: 흉내 낸 환경의 한계](https://vitest.dev/guide/browser/why#the-simulation-caveat),
[axe-core 문서: JSDOM 지원 범위](https://github.com/dequelabs/axe-core#supported-browsers).

**Incorrect 1 (CSS 클래스로 접는 내용을 `toBeVisible`로 확인해 접혀 있어도 통과합니다):**

<<< ../examples/vitest-assert-only-what-a-simulated-dom-computes/01-incorrect.test.tsx

**Correct 1 (펼침을 나타내는 속성을 확인합니다):**

<<< ../examples/vitest-assert-only-what-a-simulated-dom-computes/02-correct.test.tsx

**Incorrect (두 폭이 모두 0이라 글이 넘쳐도 통과합니다):**

<<< ../examples/vitest-assert-only-what-a-simulated-dom-computes/03-incorrect.test.tsx
