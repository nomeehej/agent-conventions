---
title: State Scope, Non-Goals and Done Criteria
titleKo: 범위, 비목표, 완료 기준 명시
impact: HIGH
impactDescription: 범위 밖 요구가 구현 중에 늘어나는 일과 끝났는지 판정할 기준이 없는 일을 막습니다
appliesWhen:
  - 화면 설계서를 새로 쓸 때
  - 화면 설계서의 구현 범위, 제외 범위, 완료 기준을 적거나 고칠 때
reviewWith: stage-derive-checks-from-state-tables
tags: structure, scope, non-goals, done
---

## State Scope, Non-Goals and Done Criteria

**Impact: HIGH (범위 밖 요구가 구현 중에 늘어나는 일과 끝났는지 판정할 기준이 없는 일을 막습니다)**

화면 설계서는 `Overview`와 `Plan` 사이의 `Scope`에 `범위 및 완료 기준` 표를 둡니다.
구현 범위는 이번에 만드는 범위, 제외 범위는 만들지 않는 비목표, 완료 기준은 끝났다고 보는 기준입니다.
범위를 적지 않으면 요구가 구현 중에 늘어나기 때문입니다.
완료 기준을 적지 않으면 완료를 사람마다 다르게 읽기 때문입니다.

### 구성

`Scope`에는 이 표 하나만 둡니다.
표가 곧 결론이라 설명 문단은 두지 않습니다.
표 머리는 항목, 내용이고 한 칸에 사실이 여럿이면 첫 칸을 비운 이어지는 행에 적습니다.

| 항목 | 내용 |
| --- | --- |
| 구현 범위 | `[Overview](#overview)`의 구역을 가리키고 그 구역을 좁히는 조건만 적음. 구역 목록은 다시 적지 않음 |
| 제외 범위 | 이번에 만들지 않는 비목표. 해 볼 만하지만 하지 않기로 한 일의 이름. 없으면 `없음` |
| 완료 기준 | 첫 행은 `[Scenarios](#scenarios)`의 시나리오 전부 통과. 이어서 시나리오로 쓸 수 없는 기준만 한 행씩 |

### 판단 기준

| 완료 기준의 성격 | 적는 법 |
| --- | --- |
| 동작을 시나리오로 쓸 수 있음 | 첫 행이 덮음. 시나리오 ID와 문장은 완료 기준에 옮겨 적지 않음 |
| 시나리오로 쓸 수 없는 결과. 시각 검토, 승인 | 한 행씩. 누가 무엇과 대조해 승인하는지 |
| 답을 기다리는 질의에 달림 | `[status-default](#status-default)`처럼 질의 id를 가리킴. 답이 오면 기준으로 고쳐 씀 |

### 유의 사항

- 제외 범위는 `오류 없음`처럼 목표를 뒤집은 문장이 아닙니다.
- 제외 범위는 해도 되지만 이번에는 하지 않기로 한 일입니다.
- 제외 범위에 넣을지 남의 답이 필요하면 `question-filter-what-needs-another-person`에 따라 질의로 옮깁니다.
- 완료 기준은 화면의 끝이고 `단계별 검사 명령`은 단계의 끝입니다.
- 범위가 바뀌면 구현 범위와 제외 범위를 현행 내용으로 고칩니다.
- 바뀐 경위는 `Revisions`에만 적습니다.

### 관련 규칙

- `structure-order-screen-docs-for-two-readers`: `Scope`의 위치
- `stage-derive-checks-from-state-tables`: 완료 기준의 첫 행이 가리키는 `Scenarios` 표
- `stage-report-done-with-the-check-command`: 마지막 단계의 보고에서 완료 기준을 닫는 법
- `structure-keep-the-body-current-and-log-revisions`: 범위가 바뀌어 들어온 변경을 받는 법

참고: [Design Docs at Google: 목표와 비목표](https://www.industrialempathy.com/posts/design-docs-at-google/).

**Incorrect 1 (구현 범위가 `등`으로 열려 있고 제외 범위가 뒤집은 목표이며 완료 기준이 `모두 구현`이라 판정할 수 없습니다):**

<<< ../examples/structure-state-scope-non-goals-and-done-criteria/01-incorrect.markdown [coupon-list.md]

**Correct 1 (구역을 가리켜 좁힌 구현 범위, 하지 않기로 한 일, 시나리오 통과와 승인으로 적은 완료 기준입니다):**

<<< ../examples/structure-state-scope-non-goals-and-done-criteria/02-correct.markdown [coupon-list.md]
