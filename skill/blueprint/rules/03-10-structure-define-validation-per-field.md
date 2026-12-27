---
title: Define Validation per Field
titleKo: 입력 항목별 검증 규칙
impact: HIGH
impactDescription: 입력 항목마다 어떤 규칙을 언제 검사하고 어떤 문구를 보일지 구현 중에 추측하는 일을 막습니다
appliesWhen:
  - 설계서에 입력 칸의 형식, 길이, 필수 여부 같은 검증 규칙을 적을 때
  - 폼이나 조건 입력의 오류 문구와 검사 시점을 정할 때
reviewWith: structure-map-error-codes-to-reactions-and-copy
tags: structure, validation, form
---

## Define Validation per Field

**Impact: HIGH (입력 항목마다 어떤 규칙을 언제 검사하고 어떤 문구를 보일지 구현 중에 추측하는 일을 막습니다)**

화면 설계서는 입력이 있을 때 `SCREEN`에 `Validation` 중분류를 둡니다.
그 `[ 입력 칸 검증 규칙 ]` 표에 입력 항목마다 규칙, 검증 시점, 오류 문구를 적습니다.
구역 중분류나 `Rules`에 규칙만 적으면 검증 시점과 문구가 빠지기 때문입니다.
같은 입력 항목의 규칙이 두 곳에 다르게 적히기도 하기 때문입니다.

### 구성

표는 `입력 칸`, `항목`, `내용` 세 칸의 세로 표입니다.
규칙 하나가 한 묶음이고 묶음 사이에 가로줄을 긋습니다.

| 칸이나 항목 | 쓰는 법 |
| --- | --- |
| `입력 칸` | 구역의 구성 요소 표와 같은 이름. 묶음마다 첫 줄에 적음 |
| `항목` | `규칙`, `검증 시점`, `오류 문구`, `검사` 차례의 네 줄 |
| `규칙` | 통과 조건 하나. 필수, 형식, 길이, 범위 |
| `검증 시점` | `입력 중`, `포커스 이탈`, `제출` 가운데 하나. 기본값은 아래 판단 기준 |
| `오류 문구` | 규칙을 어겼을 때 입력 칸 옆에 보이는 문구 원문 |
| `검사` | 그 규칙을 덮는 시나리오 ID. `stage-derive-checks-from-state-tables` |

### 판단 기준

근거 자료가 검증 시점을 정하지 않았으면 아래 기본값을 씁니다.
기본값과 다르게 정하면 `Dev decision` 카드를 남깁니다.

| 규칙의 종류 | 검증 시점 |
| --- | --- |
| 필수 | `제출` |
| 형식, 범위, 최소 길이, 두 입력 칸의 순서 | `포커스 이탈` |
| 최대 길이. 형식과 한 규칙으로 묶이면 위 행 | `입력 중` |

### 유의 사항

- `Validation`에는 화면이 요청 전에 검사하는 규칙만 적습니다.
- 화면 검증은 서버 검증을 대신하지 않습니다.
- 자료마다 입력 규칙이 다르면 spec 값을 Fallback으로 적용하고 질의로 남깁니다.
  기준은 `material-build-the-truth-table-first`가 정합니다.
- 서버도 같은 입력을 검사하므로 400 반응은 `Errors`에 적습니다.
- 오류 문구는 `Validation` 표에만 적고 `Copy`에 되풀이하지 않습니다.
- 오류 문구에는 어긴 규칙과 고칠 방법을 적습니다.
- 근거 자료에 없는 길이, 범위, 오류 문구는 지어내지 않습니다.
- 그런 값은 `question-filter-what-needs-another-person`에 따라 질의로 남깁니다.

### 관련 규칙

- `structure-map-error-codes-to-reactions-and-copy`: 서버가 돌려주는 검증 오류 400의 반응과 문구
- `structure-order-screen-docs-for-two-readers`: `Validation`을 `SCREEN`에 두는 기준

참고: [W3C WAI: 폼 검증](https://www.w3.org/WAI/tutorials/forms/validation/),
[Nielsen Norman Group: 오류 메시지 지침](https://www.nngroup.com/articles/error-message-guidelines/).

**Incorrect 1 (규칙을 구성 요소 표의 한 칸에 문장으로 적어 검증 시점과 오류 문구가 없습니다):**

<<< ../examples/structure-define-validation-per-field/01-incorrect.txt [coupon-form.txt]

**Correct 1 (규칙마다 묶음 하나에 규칙, 검증 시점, 오류 문구, 검사를 세로로 적습니다):**

<<< ../examples/structure-define-validation-per-field/02-correct.txt [coupon-form.txt]
