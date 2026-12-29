---
title: Write One Name on One Row
titleKo: 이름 하나에 한 줄
impact: HIGH
impactDescription: 이름을 찾으면 그 줄에서 설명이 끝납니다
appliesWhen:
  - 상자에 이름 줄을 추가하거나 바꿀 때
  - 한 줄에 두 이름을 묶거나 설명을 다음 줄로 이으려 할 때
requiresSelected: shape-lay-out-a-box-as-title-rows-and-tags
tags: comments, boxes
---

## Write One Name on One Row

**Impact: HIGH (이름을 찾으면 그 줄에서 설명이 끝납니다)**

이름 하나의 설명은 한 줄에서 끝냅니다.
두 이름을 묶거나 다음 줄로 이으면 표처럼 읽을 수 없기 때문입니다.

| 조건 | 처리 |
| --- | --- |
| 두 이름의 설명이 비슷한 경우 | 이름마다 한 줄을 적습니다 |
| 두 이름에 함께 걸리는 조건인 경우 | `@constraint`에 두 이름을 적습니다 |
| 설명이 140열을 넘는 경우 | 문장을 줄입니다. 남는 사실은 태그 줄로 옮깁니다 |
| 이름을 옮긴 말밖에 적을 내용이 없는 경우 | 그 이름의 줄을 적지 않습니다 |

- 이름은 코드에 있는 그대로 적습니다. 클래스는 앞의 점 없이 적습니다.
- 이름 줄 하나에는 문장을 둘까지 적습니다.

**Incorrect 1 (두 필드를 한 줄에 묶습니다):**

<<< ../examples/shape-write-one-name-on-one-row/01-incorrect.ts

**Correct 1 (필드마다 한 줄을 적습니다):**

<<< ../examples/shape-write-one-name-on-one-row/02-correct.ts

**Incorrect 2 (설명을 다음 줄로 잇습니다):**

<<< ../examples/shape-write-one-name-on-one-row/03-incorrect.ts

**Correct 2 (설명을 줄이고 주의할 사실은 `@caution`으로 옮깁니다):**

<<< ../examples/shape-write-one-name-on-one-row/04-correct.ts
