---
title: Justify Exceptions With a Checkable Reason
titleKo: 확인할 수 있는 예외의 근거
impact: MEDIUM
impactDescription: 예외에 근거가 있는지 코드에서 바로 확인합니다
appliesWhen:
  - 규칙이 허용한 예외를 코드에 남길 때
  - 이미 있는 `@exception`의 내용을 바꿀 때
requiresSelected: tag-write-facts-on-tag-lines
tags: comments, tags
---

## Justify Exceptions With a Checkable Reason

**Impact: MEDIUM (예외에 근거가 있는지 코드에서 바로 확인합니다)**

규칙이 허용한 예외는 그 선언의 상자에 `@exception`으로 적습니다.
근거는 다른 사람이 확인할 수 있는 사실이어야 합니다.
“성능을 위해”, “안전하게”, “필요해서”는 확인할 수 없으므로 근거가 되지 않습니다.

| 근거 | 적는 내용 |
| --- | --- |
| 외부 패키지와 API의 제약 | 어떤 API가 어떻게 동작하는지 |
| 측정한 결과 | 측정한 대상과 수치 |
| 제품의 명세와 결정 | 코드가 따르는 조건. 기록의 ID는 `@ref`에 적습니다 |

- 함수 안과 JSX 안의 예외도 그 함수나 컴포넌트의 상자에 적습니다.
  본문에 구획의 상자가 있으면 그 코드가 있는 구획의 상자에 적습니다.
- 어느 줄의 예외인지 알 수 있도록 API나 변수의 이름을 문장에 적습니다.
- 린트 규칙을 끄는 이유는 `// biome-ignore 규칙: 이유`처럼 도구의 형식으로 적습니다.

참고: [Biome 문서: 억제 주석](https://biomejs.dev/analyzer/suppressions/).

**Incorrect 1 (확인할 수 없는 말을 근거로 적습니다):**

<<< ../examples/tag-justify-exceptions-with-a-checkable-reason/01-incorrect.ts

**Correct 1 (외부 패키지의 동작을 근거로 적습니다):**

<<< ../examples/tag-justify-exceptions-with-a-checkable-reason/02-correct.ts

**Incorrect 2 (무엇을 측정했는지 알 수 없습니다):**

<<< ../examples/tag-justify-exceptions-with-a-checkable-reason/03-incorrect.ts

**Correct 2 (측정한 대상과 수치를 적습니다):**

<<< ../examples/tag-justify-exceptions-with-a-checkable-reason/04-correct.ts

**Correct (JSX의 예외를 컴포넌트의 상자에 적습니다):**

<<< ../examples/tag-justify-exceptions-with-a-checkable-reason/05-correct.tsx
