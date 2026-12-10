---
title: State Scope, Non-Goals and Done Criteria
titleKo: 범위, 비목표, 완료 기준 명시
impact: HIGH
impactDescription: 범위 밖 요구가 구현 중에 늘어나는 일과 끝났는지 판정할 기준이 없는 일을 막습니다
appliesWhen:
  - 화면 설계서를 새로 쓸 때
  - 화면 설계서의 이번 범위, 만들지 않을 일, 완료 기준을 적거나 고칠 때
reviewWith: stage-derive-checks-from-state-tables
tags: structure, scope, non-goals, done
---

## State Scope, Non-Goals and Done Criteria

**Impact: HIGH (범위 밖 요구가 구현 중에 늘어나는 일과 끝났는지 판정할 기준이 없는 일을 막습니다)**

화면 설계서는 요약부의 `Overview`와 `Plan` 사이에 `Scope` 절을 둡니다.
`In`은 이번에 만드는 범위, `Out`은 만들지 않는 비목표, `Done when`은 끝났다고 보는 기준입니다.
범위를 적지 않으면 요구가 구현 중에 늘어나기 때문입니다.
완료 기준을 적지 않으면 완료를 사람마다 다르게 읽기 때문입니다.

### 구성

`Scope` 절은 세 줄만 둡니다.
세 줄이 곧 결론이라 결론 줄은 따로 두지 않습니다.

| 줄 | 내용 |
| --- | --- |
| `In` | `Overview`의 구역 색인으로 링크하고 그 구역을 좁히는 조건만 적음. 구역 목록은 다시 적지 않음 |
| `Out` | 이번에 만들지 않는 비목표. 해 볼 만하지만 하지 않기로 한 일의 이름. 없으면 `없음` |
| `Done when` | 항목 목록. 첫 항목은 `Scenarios` 표 전부 통과. 이어서 시나리오로 쓸 수 없는 기준만 |

### 판단 기준

| 완료 기준의 성격 | 적는 법 |
| --- | --- |
| 동작을 시나리오로 쓸 수 있음 | 첫 항목이 덮음. 시나리오 ID와 문장은 `Done when`에 옮겨 적지 않음 |
| 시나리오로 쓸 수 없는 결과. 시각 검토, 승인 | 항목 하나씩. 누가 무엇과 견주어 승인하는지 |
| 답을 기다리는 질의에 달림 | 질의 링크. 답이 오면 기준으로 고쳐 씀 |

### 유의 사항

- `Out`은 `오류 없음`처럼 목표를 뒤집은 문장이 아닙니다.
- `Out`은 해도 되지만 이번에는 하지 않기로 한 일입니다.
- `Out`에 넣을지 남의 답이 필요하면 `question-filter-what-needs-another-person`에 따라 질의로 옮깁니다.
- `Done when`은 화면의 끝이고 `Plan` 표의 `Check`는 단계의 끝입니다.
- 범위가 바뀌면 `In`, `Out`을 현행 내용으로 고칩니다.
- 날짜 꼬리표는 달지 않습니다.

### 관련 규칙

- `structure-order-screen-docs-for-two-readers`: `Scope` 절의 위치
- `stage-derive-checks-from-state-tables`: `Done when`의 첫 항목에 쓰는 `Scenarios` 표
- `stage-report-done-with-the-check-command`: 마지막 단계의 보고에서 `Done when`을 닫는 법
- `structure-keep-the-body-current-and-log-changes-apart`: 범위가 바뀌어 들어온 변경을 받는 법

참고: [Design Docs at Google: 목표와 비목표](https://www.industrialempathy.com/posts/design-docs-at-google/).

**Incorrect 1 (`In`이 `등`으로 열려 있고 `Out`이 뒤집은 목표이며 완료를 `다 만들면`으로 적어 판정할 수 없습니다):**

<<< ../examples/structure-state-scope-non-goals-and-done-criteria/01-incorrect.markdown

**Correct 1 (`Overview`로 링크하고 좁힌 `In`, 하지 않기로 한 일 `Out`, 시나리오 통과와 승인으로 적은 `Done when`입니다):**

<<< ../examples/structure-state-scope-non-goals-and-done-criteria/02-correct.markdown
