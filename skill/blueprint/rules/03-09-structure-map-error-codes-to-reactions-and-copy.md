---
title: Map Error Codes to Reactions and Copy
titleKo: 오류 코드별 화면 반응과 문구
impact: HIGH
impactDescription: 실패 응답마다 화면이 어떻게 반응하고 어떤 글을 보일지 구현하는 쪽이 추측하는 일을 막습니다
appliesWhen:
  - 화면 설계서에 API 오류 코드, 상태 코드, 응답 오류 문구를 적을 때
  - 요청이 실패했을 때 화면이 보일 반응을 정할 때
  - 제외: 구역 위치에 보이는 실패 모양만 적는 경우
reviewWith: structure-define-shared-behavior-once, structure-tabulate-permissions-by-role, structure-define-validation-per-field
tags: structure, errors, status, copy
---

## Map Error Codes to Reactions and Copy

**Impact: HIGH (실패 응답마다 화면이 어떻게 반응하고 어떤 글을 보일지 구현하는 쪽이 추측하는 일을 막습니다)**

이 화면이 `shared.md`와 다르게 반응하는 코드가 있으면 `Structure` 장의 `Data and API` 뒤에 `Errors` 절을 둡니다.
서버 응답은 400과 403을 포함해 코드마다 화면 반응과 글을 이 절의 표에 적습니다.
`Loading, empty and errors` 절에는 구역마다 보이는 모양만 둡니다.
코드별 반응은 `Errors` 표로 링크합니다.
그래서 같은 실패가 두 곳에 다르게 적히지 않습니다.

### 구성

| 칸 | 쓰는 법 |
| --- | --- |
| `Endpoint` | `Data and API`와 같은 이름. 모든 endpoint에 걸리면 `전체` |
| `Status or code` | HTTP 상태 코드. 서버가 주는 오류 코드가 있으면 함께 |
| `Reaction` | 화면이 하는 일. 해당 구역만 바뀌는지, 이동하는지, 다시 시도하는지 |
| `Copy` | 사용자에게 보이는 글 원문 |
| `Check` | 그 행을 덮는 시나리오 ID 링크. `stage-derive-checks-from-state-tables` |

### 판단 기준

| 오류 | 처리 |
| --- | --- |
| 두 화면 이상에서 같은 반응. 로그인 만료, 네트워크 끊김, 반응이 같은 5xx | `shared.md`의 `Errors`에 한 번만 정함. 이 절에는 행 없이 첫 줄에서 `../shared.md#errors`로 링크 |
| 이 화면만 다르게 반응하는 코드. 404, 반응이 다른 5xx | 이 절의 행 |
| 서버가 돌려주는 입력 검증 실패 400 | 이 절의 행. 반응과 글을 여기에 적음 |
| 권한 없음 403 | 이 절의 행. `Reaction`은 `Permissions`의 `Without permission` 표로 링크 |
| 다르게 반응하는 코드가 없음 | `Errors` 절 없이 `Loading, empty and errors`의 실패 칸에서 `shared.md`로 링크 |

### 유의 사항

- 오류 글은 `Errors` 표에만 적고 `Copy` 절에 되풀이하지 않습니다.
- 오류 글에는 무엇이 안 됐는지와 다음 행동을 적습니다.
- 코드 번호는 글에 쓰지 않습니다.
- 근거 자료에 없는 반응이나 오류 글은 지어내지 않습니다.
- 그런 내용은 `question-filter-what-needs-another-person`에 따라 질의로 남깁니다.

### 관련 규칙

- `structure-define-shared-behavior-once`: 두 화면 이상이 쓰는 오류 반응과 글의 정의
- `structure-define-validation-per-field`: 요청 전에 화면이 검사하는 입력 규칙
- `structure-tabulate-permissions-by-role`: 403 행의 `Reaction`에 링크를 거는 권한 없음 표

참고: [Nielsen Norman Group: 오류 메시지 지침](https://www.nngroup.com/articles/error-message-guidelines/).

**Incorrect 1 (실패 칸에 `오류 메시지 표시`만 적어 코드마다 반응과 글을 구현하는 쪽이 정해야 합니다):**

<<< ../examples/structure-map-error-codes-to-reactions-and-copy/01-incorrect.markdown

**Correct 1 (이 화면이 다르게 반응하는 코드마다 반응과 글을 표로 적고 공통 오류는 첫 줄에서 공통 명세로 링크합니다):**

<<< ../examples/structure-map-error-codes-to-reactions-and-copy/02-correct.markdown
