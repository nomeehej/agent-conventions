---
title: Confirm Response Shapes with Captures
titleKo: 캡처 기반 응답 모양 확인
impact: CRITICAL
impactDescription: spec과 mock만 보고 적은 응답 모양이 실제 응답과 달라 화면이 틀리는 일을 막습니다
appliesWhen:
  - 화면 설계서에 API 응답 필드나 값 규칙을 적을 때
  - spec에 없는 필드나 빈 배열 처리를 설계서에 넣으려 할 때
tags: material, api, capture, spec
---

## Confirm Response Shapes with Captures

**Impact: CRITICAL (spec과 mock만 보고 적은 응답 모양이 실제 응답과 달라 화면이 틀리는 일을 막습니다)**

응답 필드의 뜻, 형식, 기준은 실제 응답 캡처로 확인하고 적습니다.
spec에 없는 내용은 mock에도 없습니다. mock은 spec 위에 만든 값이기 때문입니다.
확인한 내용은 화면 설계서 [Data and API]의 `[ 응답 필드 ]` 표에 적고 확인 칸에 캡처 파일과 날짜를 둡니다.

### 자료별 한계

| 근거 자료 | 알 수 있는 내용 | 알 수 없는 내용 |
| --- | --- | --- |
| spec | 필드 이름, 타입, 필수 여부 | 날짜 형식의 실제 모양, 코드 값의 실제 집합, 통계 기준 |
| mock | 화면이 그려지는지 | 실제 값의 분포, 서버가 거르는 규칙 |
| 캡처 | 위 전부 | 아직 없는 endpoint |

### 판단 기준

```mermaid
flowchart LR
	q1{"그 필드의<br>캡처가 있는가?"} -- 아니요 --> r1("캡처 대조 전,<br>Follow-up 표")
	q1 -- 예 --> q2{"캡처에 그 경우가<br>있는가?"} -- 아니요 --> r2("처리를 만들지 않음")
	q2 -- 예 --> r3("캡처대로 적음")
```

### 유의 사항

- 캡처에 없는 경우는 처리를 만들지 않습니다. spec에 `minItems`가 없어도 빈 배열이 온다는 근거는 아닙니다.
- 캡처가 없는 응답 필드는 확인 칸에 `캡처 대조 전`을 적습니다.
  [Follow-up]의 `[ 구현 후 확인 사항 ]` 표에도 한 행을 더합니다.
- 추측한 형식을 확정처럼 쓰지 않습니다.

### 관련 규칙

- `question-filter-what-needs-another-person`: 서버 문자열과 수치의 뜻을 물을지

참고: [Martin Fowler: Contract Test](https://martinfowler.com/bliki/ContractTest.html).

**Incorrect 1 (mock 값과 spec만으로 형식과 빈 배열 처리를 확정합니다):**

<<< ../examples/material-confirm-response-shapes-with-captures/01-incorrect.txt [coupon-list.txt]

**Correct 1 (캡처로 확인한 행과 대조 전인 행을 나누고 빈 배열 처리를 만들지 않습니다):**

<<< ../examples/material-confirm-response-shapes-with-captures/02-correct.txt [coupon-list.txt]
