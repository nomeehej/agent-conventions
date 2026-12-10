---
title: Define Validation per Field
titleKo: 입력 칸별 검증 규칙
impact: HIGH
impactDescription: 입력 칸마다 어떤 규칙을 언제 검사하고 어떤 글을 보일지 구현 중에 추측하는 일을 막습니다
appliesWhen:
  - 설계 문서에 입력 칸의 형식, 길이, 필수 여부 같은 검증 규칙을 적을 때
  - 폼이나 조건 입력의 오류 문구와 검사 시점을 정할 때
reviewWith: structure-map-error-codes-to-reactions-and-copy
tags: structure, validation, form
---

## Define Validation per Field

**Impact: HIGH (입력 칸마다 어떤 규칙을 언제 검사하고 어떤 글을 보일지 구현 중에 추측하는 일을 막습니다)**

화면 설계서는 입력 칸이 있을 때 `Screen` 장에 `Validation` 절을 둡니다.
그 절에 칸마다 규칙, 검사 시점, 오류 글을 표로 적습니다.
구역 절이나 `Rules`에 규칙만 적으면 검사 시점과 글이 빠지기 때문입니다.
같은 칸의 규칙이 두 곳에 다르게 적히기도 하기 때문입니다.

### 구성

| 칸 | 쓰는 법 |
| --- | --- |
| `Field` | 입력 칸 이름. 구역 절의 칸 이름과 같음 |
| `Rule` | 통과 조건. 필수, 형식, 길이, 범위. 한 줄에 규칙 하나 |
| `When` | 검사 시점. `입력 중`, `포커스 이탈`, `제출` 가운데 하나 |
| `Message` | 규칙을 어겼을 때 칸 옆에 보이는 글 원문 |
| `Check` | 그 행을 덮는 시나리오 ID 링크. `stage-derive-checks-from-state-tables` |

절 제목 아래 첫 줄에 규칙 수와 서버 400이 `Errors`에 있다는 안내를 한 줄로 적습니다.

### 유의 사항

- `Validation`에는 화면이 요청 전에 검사하는 규칙만 적습니다.
- 화면 검증은 서버 검증을 대신하지 않습니다.
- 서버도 같은 입력을 검사하므로 400 반응은 `Errors`에 적습니다.
- 오류 글은 `Validation` 표에만 적고 `Copy` 절에 되풀이하지 않습니다.
- 오류 글에는 어긴 규칙과 고칠 방법을 적습니다.
- 근거 자료에 없는 길이, 범위, 오류 글은 지어내지 않습니다.
- 그런 값은 `question-filter-what-needs-another-person`에 따라 질의로 남깁니다.

### 관련 규칙

- `structure-map-error-codes-to-reactions-and-copy`: 서버가 돌려주는 검증 오류 400의 반응과 글
- `structure-order-screen-docs-for-two-readers`: `Validation`을 `Screen` 장에 두는 기준

참고: [W3C WAI: 폼 검증](https://www.w3.org/WAI/tutorials/forms/validation/),
[Nielsen Norman Group: 오류 메시지 지침](https://www.nngroup.com/articles/error-message-guidelines/).

**Incorrect 1 (규칙을 구역 표의 한 칸에 문장으로 적어 검사 시점과 오류 글이 없습니다):**

<<< ../examples/structure-define-validation-per-field/01-incorrect.markdown

**Correct 1 (입력 칸마다 규칙, 검사 시점, 오류 글을 한 행으로 적습니다):**

<<< ../examples/structure-define-validation-per-field/02-correct.markdown
