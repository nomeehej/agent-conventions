---
title: Map Error Codes to Reactions and Copy
titleKo: 오류 코드별 화면 반응과 문구
impact: HIGH
impactDescription: 실패 응답마다 화면이 어떻게 반응하고 어떤 문구를 보일지 구현하는 쪽이 추측하는 일을 막습니다
appliesWhen:
  - 화면 설계서에 API 오류 코드, 상태 코드, 응답 오류 문구를 적을 때
  - 요청이 실패했을 때 화면이 보일 반응을 정할 때
  - 제외: 구역 위치에 보이는 실패 모양만 적는 경우
reviewWith: structure-define-shared-behavior-once, structure-tabulate-permissions-by-role, structure-define-validation-per-field
tags: structure, errors, status, copy
---

## Map Error Codes to Reactions and Copy

**Impact: HIGH (실패 응답마다 화면이 어떻게 반응하고 어떤 문구를 보일지 구현하는 쪽이 추측하는 일을 막습니다)**

이 화면이 `project.md`의 `Errors`와 다르게 반응하는 코드가 있으면 `Structure`의 `Errors` 중분류에 적습니다.
`Errors`는 `Data and API` 바로 뒤에 둡니다.
서버 응답은 400과 403을 포함해 코드마다 반응과 화면 문구를 endpoint별 표에 적습니다.
`Loading, empty and errors`에는 구역마다 보이는 모양만 두고 코드별 반응은 `[Errors](#errors)`를 가리킵니다.
그래서 같은 실패가 두 곳에 다르게 적히지 않습니다.

### 구성

| 표 | 쓰는 법 |
| --- | --- |
| `공통 오류` | 표 오류, 반응과 화면 문구의 정의. `project.md` `Errors`의 코드 이름을 가리키고 반응은 되풀이하지 않음 |
| `` **`GET /api/coupons` 오류** `` | endpoint마다 표 하나. 이름 줄의 endpoint는 `Data and API`와 같은 이름. 표 머리는 코드, 반응, 화면 문구, 검사 |

endpoint별 표는 코드마다 한 행입니다.

| 칸 | 쓰는 법 |
| --- | --- |
| 코드 | HTTP 상태 코드. 서버가 주는 오류 코드가 있으면 함께. 예: 409 `COUPON_EXPIRED`. FE가 제안한 코드는 뒤에 `(FE 제안)` |
| 반응 | 화면이 하는 일. 해당 구역만 바뀌는지, 이동하는지, 다시 시도하는지 |
| 화면 문구 | 사용자에게 보이는 문구 원문 |
| 검사 | 그 코드를 덮는 시나리오 ID. `stage-derive-checks-from-state-tables` |

### 판단 기준

| 오류 | 처리 |
| --- | --- |
| 두 화면 이상에서 같은 반응. 로그인 만료, 네트워크 오류, 반응이 같은 5xx | `project.md`의 `Errors`에 한 번만 정함. 이 화면은 `공통 오류` 표에서 가리킴 |
| 이 화면만 다르게 반응하는 코드. 404, 409, 반응이 다른 5xx | endpoint별 표의 행 |
| 서버가 돌려주는 입력 검증 실패 400 | endpoint별 표의 행. 반응과 문구를 여기에 적음 |
| 권한 없음 403 | endpoint별 표의 행. 화면 문구는 `[Permissions](#permissions)`의 권한 미보유 시 화면을 가리킴 |
| 다르게 반응하는 코드가 없음 | `Errors` 없이 `Loading, empty and errors`의 실패 행에서 `project.md`의 `Errors`를 가리킴 |

### 유의 사항

- 오류 문구는 `Errors` 표에만 적고 `Copy`에 되풀이하지 않습니다.
- 오류 문구에는 무엇이 안 됐는지와 다음 행동을 적습니다.
- 코드 번호는 문구에 쓰지 않습니다.
- 근거 자료에 없는 반응이나 오류 문구는 지어내지 않습니다.
- 그런 내용은 `question-filter-what-needs-another-person`에 따라 질의로 남깁니다.

### 관련 규칙

- `structure-define-shared-behavior-once`: 두 화면 이상이 쓰는 오류 반응과 문구의 정의
- `structure-define-validation-per-field`: 요청 전에 화면이 검사하는 입력 규칙
- `structure-tabulate-permissions-by-role`: 403의 화면 문구가 가리키는 권한 미보유 시 화면

참고: [Nielsen Norman Group: 오류 메시지 지침](https://www.nngroup.com/articles/error-message-guidelines/).

**Incorrect 1 (실패 행에 `오류 메시지 표시`만 적어 코드마다 반응과 문구를 구현하는 쪽이 정해야 합니다):**

<<< ../examples/structure-map-error-codes-to-reactions-and-copy/01-incorrect.markdown [coupon-list.md]

**Correct 1 (공통 오류는 프로젝트 설계서를 가리키고 이 화면이 다르게 반응하는 코드마다 반응, 문구, 검사를 적습니다):**

<<< ../examples/structure-map-error-codes-to-reactions-and-copy/02-correct.markdown [coupon-list.md]
