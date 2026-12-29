---
title: Keep Comments Out of JSX Children
titleKo: JSX 요소의 이유 주석을 두는 위치
impact: HIGH
impactDescription: JSX에는 화면 구조만 남고 이유는 그 요소와 함께 옮겨집니다
appliesWhen:
  - JSX 자식 자리에 주석을 쓰거나 기존 JSX 주석을 옮길 때
  - JSX 요소 하나에 이유나 예외를 적을 때
  - `return` 위에 화면 구역을 설명하는 주석을 쓰려 할 때
reviewWith: typescript/docs-write-comments-about-purpose-and-constraints
tags: docs, jsx, comments
---

## Keep Comments Out of JSX Children

**Impact: HIGH (JSX에는 화면 구조만 남고 이유는 그 요소와 함께 옮겨집니다)**

JSX 자식 자리에는 주석을 두지 않습니다.
요소 하나의 이유는 그 요소의 여는 태그 안에 `//` 한 줄로 적습니다.
화면 구역은 컴포넌트 이름과 BEM 클래스 이름으로 드러냅니다.

| 위치 | 주석 |
| --- | --- |
| 여는 태그 안 속성 사이 | 이름과 코드에 없는 이유가 있을 때만 `//` 한 줄로 적습니다. 규칙이 허용한 예외는 `// 예외: …`입니다 |
| JSX 자식 자리 | `{/* */}`를 포함해 두지 않습니다 |
| `return` 바로 위 | 화면 구역을 나열하는 상자를 두지 않습니다 |

예외의 근거는 `typescript/docs-justify-convention-exceptions-with-a-reason-comment`를 따릅니다.
데이터 흐름의 이유는 `docs-explain-the-data-block-not-each-hook`의 상자에 적습니다.

참고: [Code Complete 2판 32.5절 Commenting Techniques](https://stevemcconnell.com/books/),
[Google TypeScript 스타일 가이드: 이름만 되풀이하는 주석 피하기](https://google.github.io/styleguide/tsguide.html).

**Incorrect 1 (구역 이름을 옮긴 설명을 JSX 자식 자리에 둡니다):**

<<< ../examples/docs-keep-comments-out-of-jsx-children/01-incorrect.tsx

**Correct 1 (구역은 이름으로 드러내고 이름에 없는 이유만 여는 태그 안에 적습니다):**

<<< ../examples/docs-keep-comments-out-of-jsx-children/02-correct.tsx

**Incorrect 2 (예외 이유를 JSX 자식 자리에 둡니다):**

<<< ../examples/docs-keep-comments-out-of-jsx-children/03-incorrect.tsx

**Correct 2 (예외 이유는 그 요소의 여는 태그 안에 `//` 한 줄로 적습니다):**

<<< ../examples/docs-keep-comments-out-of-jsx-children/04-correct.tsx
