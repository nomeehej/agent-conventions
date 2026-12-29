---
title: Open Transactions Only in Services
titleKo: service만 여는 트랜잭션과 잠금의 순서
impact: CRITICAL
impactDescription: 동시에 온 요청이 서로의 쓰기를 덮지 않고 거절한 동작이 반만 저장되지 않습니다
appliesWhen:
  - 문장 둘 이상이 함께 저장되어야 할 때
  - 저장된 값을 읽어 판단한 뒤 쓸 때
  - 행을 잠그거나 잠그는 순서를 바꿀 때
reviewWith: >-
  service-keep-outside-calls-out-of-transactions, database-guard-invariants-with-constraints,
  service-return-refusals-and-throw-failures
tags: service, transaction, drizzle
---

## Open Transactions Only in Services

**Impact: CRITICAL (동시에 온 요청이 서로의 쓰기를 덮지 않고 거절한 동작이 반만 저장되지 않습니다)**

트랜잭션은 service만 열고 그 안에서 잠금, 읽기, 판단, 쓰기의 차례를 지킵니다.
잠그기 전에 읽은 값으로 판단하면 그 사이에 바뀐 값을 덮어씁니다.

### 트랜잭션이 필요한 때

| 동작 | 처리 |
| --- | --- |
| 읽기만 함 | 열지 않습니다. 여러 읽기가 같은 시점이어야 하면 격리 수준을 적고 엽니다 |
| 쓰는 문장이 하나이고 판단에 저장된 값이 필요 없음 | 열지 않습니다. 문장 하나는 스스로 원자적입니다 |
| 쓰는 문장이 둘 이상 | 엽니다 |
| 저장된 값을 읽고 판단해서 씀 | 엽니다. 판단에 쓰는 행을 먼저 잠급니다 |
| 있는지, 누구의 것인지처럼 뒤에 바뀌지 않는 것만 봄 | 잠그지 않습니다. 그 사이에 지워진 경우는 제약이나 `where`가 막습니다 |

### 트랜잭션 안의 차례

| 차례 | 하는 일 |
| --- | --- |
| 1 | `lock…` query로 판단에 쓰는 행을 잠그고 그 결과를 읽습니다 |
| 2 | 판단합니다. 안 되면 여기서 거절을 돌려줍니다 |
| 3 | 씁니다 |

**거절을 돌려주면 트랜잭션은 되돌아가지 않고 커밋됩니다.**
되돌리는 것은 던진 오류뿐입니다.
그래서 모든 거절은 첫 쓰기보다 앞에 둡니다.

| 거절을 아는 때 | 처리 |
| --- | --- |
| 읽은 값으로 앎 | 잠그고 판단해서 쓰기 전에 돌려줍니다 |
| 쓰기 하나의 결과로 앎(재고가 모자라면 바뀐 행이 없음) | 그 쓰기를 맨 앞에 둡니다 |
| 쓰기 둘 이상의 결과로 앎 | 쓸 행을 `lock…` query로 모두 잠그고 function이 한 번에 판단한 뒤 씁니다 |
| 부른 service가 거절함 | 그 service를 첫 쓰기로 셉니다. 거절하는 service가 둘이면 부르지 않고 그 안의 query와 function을 직접 씁니다 |

### 잠그는 순서

여러 행을 잠그는 service는 모두 같은 순서로 잠급니다.
두 요청이 서로 다른 순서로 잠그면 DB가 한쪽을 교착 상태 오류로 끊고 그 요청은 500이 됩니다.

| 잠글 행 | 순서 |
| --- | --- |
| 표가 둘 이상 | 프로젝트 계약에 한 줄로 적은 표의 순서. `coupon → order → stock`이 그 예입니다. 어느 차례든 모든 service가 같으면 됩니다 |
| 한 표의 행이 여럿 | 기본 키의 오름차순. `orderBy`를 적은 `lock…` query 하나로 잠급니다 |
| 새로 넣는 행 | 순서에 세지 않습니다. `unique` 값이 겹칠 수 있는 행을 여럿 넣으면 그 값의 오름차순으로 넣습니다 |
| 잠글 행이 없음(다음 번호 정하기, 아직 없는 이름) | `pg_advisory_xact_lock`을 부르는 `lock…` query. 표와 함께 순서를 적은 줄에 넣습니다 |

행을 잠그는 `lock…` query는 `for("no key update")`로 잠급니다.
행을 넣으면 DB가 외래 키로 가리키는 행을 함께 잠그는데, `for("update")`는 그 잠금과 부딪혀 순서에 없던 교착을 만듭니다.
행을 지울 때만 `for("update")`를 씁니다.
값을 바꾸는 `UPDATE`도 그 행을 잠급니다.
`WHERE id IN (…)`으로 여러 행을 한 번에 고치는 문장은 잠그는 순서를 약속하지 않으므로 먼저 잠급니다.

### 유의 사항

- 콜백 안에서는 받은 `transaction`만 넘깁니다. 바깥 `database`로 쓴 문장은 다른 연결에서 따로 저장됩니다.
- `lock…`과 문장이 둘 이상인 query는 `Transaction`을 받습니다. 연결을 넘기면 컴파일이 멈춥니다.
  트랜잭션 밖에서 잠그면 그 문장이 끝나자마자 풀립니다.
- service가 받은 첫 인자가 이미 트랜잭션이면 그 안에서 연 트랜잭션은 저장점이 됩니다.
  안쪽이 던진 오류가 밖까지 나가면 함께 되돌아가고, 안쪽이 돌려준 거절은 앞의 쓰기와 함께 커밋됩니다.
- 잠근 채로 바깥을 부르지 않습니다(`service-keep-outside-calls-out-of-transactions`).

참고: [PostgreSQL 문서: 행 잠금과 교착
상태](https://www.postgresql.org/docs/current/explicit-locking.html),
[PostgreSQL 문서: Read Committed](https://www.postgresql.org/docs/current/transaction-iso.html),
[Drizzle 문서: 트랜잭션](https://orm.drizzle.team/docs/transactions).

**Incorrect 1 (잠그기 전에 읽은 수량으로 재고의 차이를 계산합니다):**

<<< ../examples/service-open-transactions-only-in-services/01-incorrect.ts

**Correct 1 (트랜잭션 안에서 주문을 잠그고, `Transaction` 타입이 잠금을 밖에서 부르지 못하게 합니다):**

<<< ../examples/service-open-transactions-only-in-services/02-correct-1.ts

<<< ../examples/service-open-transactions-only-in-services/02-correct-2.ts

**Incorrect 2 (주문을 넣은 뒤 거절을 돌려줘서 거절한 주문이 저장됩니다):**

<<< ../examples/service-open-transactions-only-in-services/03-incorrect.ts

**Correct 2 (거절을 아는 쓰기를 맨 앞에 두어 거절하면 아무것도 저장되지 않습니다):**

<<< ../examples/service-open-transactions-only-in-services/04-correct.ts

**Incorrect 3 (상품을 하나씩 빼다가 거절해서 앞에서 뺀 상품의 재고만 줄어듭니다):**

<<< ../examples/service-open-transactions-only-in-services/05-incorrect.ts

**Correct 3 (쓸 행을 모두 잠그고 한 번에 판단한 뒤 씁니다):**

<<< ../examples/service-open-transactions-only-in-services/06-correct-1.ts

<<< ../examples/service-open-transactions-only-in-services/06-correct-2.ts
