---
title: Describe Behavior and Screen State
titleKo: 동작과 화면 상태를 적는 문장
impact: HIGH
impactDescription: 주석을 다시 해석하지 않고 한 번에 읽습니다
appliesWhen:
  - 주석의 문장을 추가, 수정, 번역하거나 검토할 때
tags: comments, sentences
---

## Describe Behavior and Screen State

**Impact: HIGH (주석을 다시 해석하지 않고 한 번에 읽습니다)**

주석은 개발 문서의 문장으로 씁니다.
함수는 하는 일을 동사로 적고, 화면은 상태를 조건으로 적습니다.

### 구성

| 내용 | 문장의 꼴 |
| --- | --- |
| 함수의 `@desc` | `[기준]에 따라 [동작]하며, [결과]를 반환합니다.` |
| 조건과 결과 | `[조건]인 경우, [결과]합니다.` |
| 화면에 나타나는 것 | 피동으로 적습니다. 예: 표시됩니다, 전달됩니다, 포함됩니다 |
| 제목 | 선언의 이름을 한국어로 옮긴 명사. 예: 노트 전송, 열린 세션 조회 |

### 판단 기준

| 기준 | 쓰지 않는 문장 | 쓰는 문장 |
| --- | --- | --- |
| 사물을 행위자로 쓰지 않습니다 | 셀이 보이는 수 | 셀에 표시되는 수 |
| 유저가 아니라 화면의 상태를 조건으로 적습니다 | 바닥을 보던 유저만 새 줄을 따라갑니다 | 스크롤이 최하단인 경우, 새로운 대화를 계속 따라갑니다 |
| 함수가 하는 일과 결과를 적습니다 | 종류마다의 글과 수를 함께 줍니다 | 종류에 따라 수를 문자열로 변환하며, 반올림 전의 수를 함께 반환합니다 |
| 개발 문서의 낱말을 씁니다 | 바닥, 맨 위, 쪽, 줍니다, 받습니다 | 최하단, 최상단, 페이지, 반환합니다, 전달됩니다 |

- 마침표로 끝나는 합쇼체로 씁니다.
- 비유, 의인화, 줄인 말을 쓰지 않습니다.
- 문장을 소리 내어 읽고 어색하면 고칩니다. 도구는 문장을 확인하지 못합니다.

**Incorrect 1 (유저를 행위자로 쓰고 화면의 상태를 비유로 적습니다):**

<<< ../examples/sentence-describe-behavior-and-screen-state/01-incorrect.ts

**Correct 1 (화면의 상태를 조건으로 적습니다):**

<<< ../examples/sentence-describe-behavior-and-screen-state/02-correct.ts

**Incorrect 2 (셀을 행위자로 쓰고 하는 일을 말하지 않습니다):**

<<< ../examples/sentence-describe-behavior-and-screen-state/03-incorrect.ts

**Correct 2 (변환과 반환하는 값을 동사로 적습니다):**

<<< ../examples/sentence-describe-behavior-and-screen-state/04-correct.ts
