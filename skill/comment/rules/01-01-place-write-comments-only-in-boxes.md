---
title: Write Comments Only in Boxes
titleKo: 상자에만 쓰는 주석
impact: HIGH
impactDescription: 코드 줄과 주석이 섞이지 않고 설명이 선언마다 한곳에 모입니다
appliesWhen:
  - 코드에 주석을 추가하거나 옮길 때
  - 함수 본문, 객체의 속성, JSX 안의 주석을 고칠 때
  - 제외: 린트와 컴파일러의 지시만 쓰는 경우
requiresSelected: shape-lay-out-a-box-as-title-rows-and-tags
reviewWith: place-put-a-box-on-every-declaration
tags: comments, boxes
---

## Write Comments Only in Boxes

**Impact: HIGH (코드 줄과 주석이 섞이지 않고 설명이 선언마다 한곳에 모입니다)**

주석은 상자에만 씁니다.
코드 줄 사이에 주석이 있으면 설명을 찾으려고 본문을 모두 읽어야 하기 때문입니다.

| 위치 | 주석 |
| --- | --- |
| 함수, 컴포넌트, 훅, 타입, 상수 묶음의 바로 위 | 상자를 둡니다 |
| 컴포넌트와 훅의 본문 | 구획마다 상자를 하나씩 둡니다. `place-put-one-box-on-each-component-section`이 정합니다 |
| 트랜잭션이 있고 본문이 30줄 이상인 service의 본문 | 구획마다 상자를 하나씩 둡니다. `place-put-one-box-on-each-service-section`이 정합니다 |
| 그 밖의 함수 본문의 문장 사이 | 두지 않습니다. 함수의 상자에 `@caution`이나 `@constraint`로 적습니다 |
| 타입의 필드, 객체의 속성 사이 | 두지 않습니다. 선언의 상자에 이름 줄이나 태그 줄로 적습니다 |
| JSX 안 | 두지 않습니다. 화면 구획의 상자에 이름 줄로 적습니다 |
| 도구가 정한 지시 | 그 도구가 정한 위치에 둡니다. 예: `// biome-ignore`, `// @ts-expect-error` |
| 라이선스 고지 | 파일의 첫 주석에 원문 그대로 둡니다 |

- TypeScript에서는 `//`만 쓰고 `/* */`와 `/** */`는 쓰지 않습니다.
- 실행하지 않는 코드를 주석으로 남기지 않습니다.
- 외부에서 가져온 파일과 생성된 파일에는 상자를 더하지 않습니다.

**Incorrect 1 (주의할 사실을 본문의 문장 사이에 적습니다):**

<<< ../examples/place-write-comments-only-in-boxes/01-incorrect.ts

**Correct 1 (같은 사실을 함수의 상자에 태그로 적습니다):**

<<< ../examples/place-write-comments-only-in-boxes/02-correct.ts

**Incorrect 2 (타입의 필드 사이에 설명을 적습니다):**

<<< ../examples/place-write-comments-only-in-boxes/03-incorrect.ts

**Correct 2 (타입의 상자에 필드마다 한 줄을 적습니다):**

<<< ../examples/place-write-comments-only-in-boxes/04-correct.ts

**Incorrect 3 (화면의 구역을 JSX 안에서 설명합니다):**

<<< ../examples/place-write-comments-only-in-boxes/05-incorrect.tsx

**Correct 3 (`return` 위의 상자에 구역마다 한 줄을 적습니다):**

<<< ../examples/place-write-comments-only-in-boxes/06-correct.tsx
