---
title: Keep Outside Calls Out of Transactions
titleKo: 트랜잭션 밖에 두는 바깥 호출
impact: HIGH
impactDescription: 느린 바깥 서버가 행의 잠금을 붙잡지 않고 되돌린 동작의 메일이 나가지 않습니다
appliesWhen:
  - service가 메일, 파일 저장, 결제, 다른 서버를 부를 때
  - 저장과 바깥 호출이 함께 성공하거나 실패해야 할 때
reviewWith: service-open-transactions-only-in-services, entry-log-failures-once-at-the-edge
tags: service, transaction, outside
---

## Keep Outside Calls Out of Transactions

**Impact: HIGH (느린 바깥 서버가 행의 잠금을 붙잡지 않고 되돌린 동작의 메일이 나가지 않습니다)**

메일, 파일, 결제처럼 DB 밖으로 나가는 호출은 트랜잭션 콜백 안에 두지 않습니다.
바깥 호출은 되돌릴 수 없고, 답이 늦으면 그동안 잠근 행을 다른 요청이 기다립니다.

### 판단 기준

```mermaid
flowchart LR
	q1{"그 결과가 있어야<br>저장하는가?"} -- 예 --> q2{"저장하지 못하고<br>남아도 되는가?"} -- 예 --> r1("먼저 부르고<br>저장")
	q1 -- 아니요 --> q3{"빠져도<br>되는가?"} -- 예 --> r2("커밋한 뒤에<br>부름")
	q2 -- 아니요 --> r4("대기로 저장하고 부른 뒤<br>결과를 저장")
	q3 -- 아니요 --> r3("할 일을 행으로<br>함께 저장")
```

| 자리 | 쓰는 때 | 중간에 끊기면 |
| --- | --- | --- |
| 먼저 부르고 저장 | 파일을 저장하고 그 키를 행에 적음 | 가리키는 행이 없는 파일이 남습니다. 타이머가 지웁니다 |
| 커밋한 뒤에 부름 | 주문 접수 메일처럼 빠져도 되는 알림 | 알림 하나가 빠집니다 |
| 할 일을 행으로 함께 저장 | 환불, 다른 시스템에 꼭 알릴 변경 | 타이머가 그 행을 다시 읽어 보냅니다 |
| 대기로 저장하고 부른 뒤 결과를 저장 | 결제 승인처럼 결과가 다음 상태를 정함 | 대기인 행이 남습니다. 타이머가 결과를 물어 맺습니다 |

### 자리마다 지킬 것

| 자리 | 지킬 것 |
| --- | --- |
| 먼저 부르고 저장 | 부르기 전에 되는지 판단하고, 트랜잭션 안에서 잠근 행으로 다시 판단합니다 |
| 커밋한 뒤에 부름 | 실패를 잡아 기록하고 응답은 성공으로 둡니다. 저장은 이미 끝났습니다 |
| 할 일을 행으로 함께 저장 | 보낸 뒤에 보냈다고 적습니다. 같은 일이 두 번 나갈 수 있으므로 받는 쪽이 알아볼 ID를 함께 보냅니다 |
| 대기로 저장하고 부른 뒤 결과를 저장 | 트랜잭션 둘로 나눕니다. 다시 물을 때 쓸 ID를 부르기 전에 저장합니다 |

바깥 호출에는 기다리는 시간의 한도를 둡니다.

참고: [microservices.io: 트랜잭션 아웃박스](https://microservices.io/patterns/data/transactional-outbox.html).

**Incorrect 1 (파일을 올리는 동안 주문 행을 잠그고 있습니다):**

<<< ../examples/service-keep-outside-calls-out-of-transactions/01-incorrect.ts

**Correct 1 (되는지 보고 파일을 올린 뒤 잠근 행으로 다시 판단합니다):**

<<< ../examples/service-keep-outside-calls-out-of-transactions/02-correct.ts

**Incorrect 2 (커밋한 뒤에 환불을 불러서 그 사이에 서버가 멈추면 환불이 사라집니다):**

<<< ../examples/service-keep-outside-calls-out-of-transactions/03-incorrect.ts

**Correct 2 (환불할 일을 같은 트랜잭션에 저장하고 타이머가 보냅니다):**

<<< ../examples/service-keep-outside-calls-out-of-transactions/04-correct-1.ts

<<< ../examples/service-keep-outside-calls-out-of-transactions/04-correct-2.ts

**Correct (커밋한 뒤의 알림은 실패를 기록하고 이어 갑니다):**

<<< ../examples/service-keep-outside-calls-out-of-transactions/05-correct.ts
