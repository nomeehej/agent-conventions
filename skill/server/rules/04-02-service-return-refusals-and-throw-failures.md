---
title: Return Refusals and Throw Failures
titleKo: 돌려주는 거절과 던지는 오류
impact: HIGH
impactDescription: 부르는 쪽이 일어날 수 있는 거절을 타입으로 모두 봅니다
appliesWhen:
  - service가 요청을 들어주지 못하는 경우를 표현할 때
  - 서버 코드에 `throw`, `try`, `catch`를 더하거나 지울 때
reviewWith: route-answer-errors-in-one-shape, service-open-transactions-only-in-services
tags: service, error
---

## Return Refusals and Throw Failures

**Impact: HIGH (부르는 쪽이 일어날 수 있는 거절을 타입으로 모두 봅니다)**

일어날 줄 아는 거절은 `{status: "…"}`로 돌려주고 일어나면 안 되는 오류만 던집니다.
던진 거절은 타입에 나타나지 않아서 부르는 쪽이 처리했는지 아무도 모릅니다.

### 판단 기준

```mermaid
flowchart LR
	q1{"입력, 저장된 상태,<br>바깥의 답으로<br>정해지는가?"} -- 예 --> r1("status 로 돌려줌")
	q1 -- 아니요 --> r2("던짐")
```

| 상황 | 처리 |
| --- | --- |
| 대상이 없음, 남의 대상, 상태가 맞지 않음, 중복, 한도를 넘음 | 돌려줍니다 |
| 바깥 서버가 안 된다고 답함(카드 한도를 넘음) | 돌려줍니다 |
| DB나 바깥 서버가 답하지 않음 | 던집니다 |
| 코드가 맞으면 생기지 않는 상태 | 던집니다 |
| 거절이 없는 동작 | 값을 그대로 돌려줍니다. `status` 하나짜리 객체를 만들지 않습니다 |

### `status`의 모양

| 대상 | 기준 |
| --- | --- |
| 거절의 이름 | 응답의 `code`로 나가는 오류 코드입니다. `snake_case`로 까닭을 적습니다. `no_order`, `not_owner`, `too_late`입니다. `error`, `failed`는 쓰지 않습니다 |
| 거절의 문구에 표시할 값 | `values` 하나에 담습니다. `{status: "no_order", values: {order: params.id}}`입니다 |
| 성공의 이름 | 성공에도 이름을 붙입니다. `placed`, `canceled`입니다 |
| 성공과 함께 보낼 값 | 같은 객체의 필드로 둡니다. `{status: "placed", order}`입니다 |
| 타입 | `as const`로 적고 반환 타입은 추론에 맡깁니다 |

거절의 이름과 오류 코드가 같으면 핸들러가 이름을 짝짓지 않고 한 줄로 옮깁니다(`route-answer-errors-in-one-shape`).
판단하는 function도 거절에는 같은 코드를 돌려줍니다.
service는 HTTP 상태를 알지 못하므로 코드의 이름만 돌려줍니다.

### `catch`를 두는 자리

| 자리 | 하는 일 |
| --- | --- |
| 앱의 `onError` | 기록하고 500으로 답합니다 |
| 타이머 | 기록하고 다음 차례를 기다립니다 |
| 실패해도 동작은 성공인 바깥 호출 | 기록하고 이어 갑니다 |
| 묶음으로 보내는 일 가운데 한 건의 실패 | 기록하고 다음 건으로 갑니다 |
| 답하는지를 묻는 확인(`/health`) | `status`로 바꾸고 503으로 답합니다 |

그 밖의 자리에서는 잡지 않습니다.
service에서 HTTP의 예외 클래스를 던지지 않습니다.

**Incorrect 1 (거절을 던져서 어떤 거절이 있는지 부르는 쪽의 타입에 없습니다):**

<<< ../examples/service-return-refusals-and-throw-failures/01-incorrect.ts

**Correct 1 (거절마다 오류 코드를 돌려줘서 핸들러가 빠짐없이 옮깁니다):**

<<< ../examples/service-return-refusals-and-throw-failures/02-correct-1.ts

<<< ../examples/service-return-refusals-and-throw-failures/02-correct-2.ts
