---
title: Finish One Action in One Service
titleKo: 업무 동작 하나를 끝까지 맡는 service
impact: HIGH
impactDescription: 어디서 불러도 같은 동작이 같은 후속 처리까지 끝납니다
appliesWhen:
  - "`_service`에 함수를 만들거나 고칠 때"
  - 저장한 뒤 함께 해야 하는 일을 더할 때
  - 타이머나 스크립트가 이미 있는 동작을 부르게 될 때
reviewWith: >-
  route-keep-handlers-to-http, service-keep-outside-calls-out-of-transactions,
  service-order-the-body-by-read-save-follow-up-result
tags: service
---

## Finish One Action in One Service

**Impact: HIGH (어디서 불러도 같은 동작이 같은 후속 처리까지 끝납니다)**

service 함수 하나는 업무 동작 하나를 처음부터 끝까지 맡습니다.
부르는 쪽이 이어서 해야 하는 일을 남기면 둘째로 부르는 쪽이 그 일을 빠뜨립니다.

### 하나의 동작에 드는 것

| 일 | 자리 |
| --- | --- |
| 대상을 찾고 잠금 | service가 query를 부릅니다 |
| 되는지 판단 | service가 function을 부릅니다 |
| 함께 바뀌는 표를 모두 씀 | 같은 트랜잭션에서 query를 부릅니다 |
| 저장 뒤의 메일, 알림, 캐시 비우기 | 같은 service에서 커밋한 뒤 |
| 결과의 이름 | `status`로 돌려줍니다 |

본문에 적는 차례는 `service-order-the-body-by-read-save-follow-up-result`가 정합니다.

### service가 service를 부를 때

| 경우 | 처리 |
| --- | --- |
| 부르려는 동작이 이 동작의 일부이고 함께 저장되어야 함 | 그 service를 부르고 첫 인자로 내 `transaction`을 넘깁니다 |
| 그 service가 바깥 호출을 함 | 트랜잭션 안에서 부르지 않습니다. 함께 저장해야 하면 그 바깥 호출을 행으로 저장하게 바꿉니다(`service-keep-outside-calls-out-of-transactions`) |
| 그 service가 거절할 수 있음 | 첫 쓰기보다 앞에서 부릅니다(`service-open-transactions-only-in-services`) |
| 두 service가 같은 여러 단계를 되풀이함 | 그 단계를 이름 붙인 service로 뺍니다 |
| 이름이 비슷할 뿐 규칙이 다름 | 따로 둡니다. 갈림을 `boolean` 인자로 합치지 않습니다 |

### 읽는 service

읽기만 하는 service는 보여 줘도 되는지를 정하고 필요한 행을 모읍니다.
query 하나를 그대로 부르는 것으로 끝나도 됩니다.

**Incorrect 1 (메일을 부르는 쪽에 맡겨서 다시 주문하기에는 메일이 나가지 않습니다):**

<<< ../examples/service-finish-one-action-in-one-service/01-incorrect-1.ts

<<< ../examples/service-finish-one-action-in-one-service/01-incorrect-2.ts

**Correct 1 (service가 메일까지 끝내서 부르는 쪽에 남는 일이 없습니다):**

<<< ../examples/service-finish-one-action-in-one-service/02-correct-1.ts

<<< ../examples/service-finish-one-action-in-one-service/02-correct-2.ts
