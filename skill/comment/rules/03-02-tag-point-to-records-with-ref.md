---
title: Point to Records With @ref
titleKo: 기록을 가리키는 `@ref`
impact: MEDIUM
impactDescription: 설명이 기록과 코드로 나뉘어 어긋나지 않습니다
appliesWhen:
  - 주석에 노드, 결정, 티켓, 문서의 ID를 적을 때
  - 기록에 있는 설명을 주석에 옮겨 적으려 할 때
requiresSelected: tag-write-facts-on-tag-lines
tags: comments, tags
---

## Point to Records With @ref

**Impact: MEDIUM (설명이 기록과 코드로 나뉘어 어긋나지 않습니다)**

기록에 있는 설명은 다시 적지 않고 ID를 `@ref`에 적습니다.
같은 설명을 두 곳에 두면 기록만 바뀌었을 때 주석이 틀린 내용으로 남기 때문입니다.

| 내용 | 적는 곳 |
| --- | --- |
| 정한 이유, 검토한 다른 안, 정한 사람과 날짜 | 기록에만 둡니다 |
| 코드가 지금 따르는 조건 | `@constraint`에 한 문장으로 적습니다. 코드로 알 수 있으면 적지 않습니다 |
| 기록의 ID | `@ref`에만 적습니다 |

- ID는 쉼표로 이어 한 줄에 적습니다. 예: `@ref  PLAN-123, PAY-210`.
- 제목, 이름 줄, 다른 태그의 문장에는 ID와 날짜를 적지 않습니다.
- 문서의 주소는 적지 않습니다. 근거가 있는 기록의 ID를 적습니다.
- 형식을 설명하는 값은 백틱으로 감쌉니다. 예: `PAY-210` 형식.

**Incorrect 1 (기록에 있는 결정의 내용을 주석에 옮겨 적습니다):**

<<< ../examples/tag-point-to-records-with-ref/01-incorrect.ts

**Correct 1 (기록의 ID만 `@ref`에 적습니다):**

<<< ../examples/tag-point-to-records-with-ref/02-correct.ts
