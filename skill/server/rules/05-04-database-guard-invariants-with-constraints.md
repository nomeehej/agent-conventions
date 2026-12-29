---
title: Guard Invariants With Constraints
titleKo: DB의 제약으로 지키는 늘 참인 조건
impact: HIGH
impactDescription: 요청 둘이 동시에 와도 중복과 음수가 저장되지 않습니다
appliesWhen:
  - 표나 열을 만들거나 고칠 때
  - 있는지 보고 없으면 넣는 동작을 만들 때
  - 개수, 잔액, 재고처럼 넘으면 안 되는 값을 바꿀 때
reviewWith: service-open-transactions-only-in-services, database-change-tables-in-compatible-steps
tags: database, constraint, drizzle
---

## Guard Invariants With Constraints

**Impact: HIGH (요청 둘이 동시에 와도 중복과 음수가 저장되지 않습니다)**

모든 행에서 늘 참이어야 하는 조건은 코드의 검사가 아니라 DB의 제약으로 지킵니다.
읽고 나서 넣는 사이에 다른 요청이 같은 것을 넣을 수 있기 때문입니다.

### 조건과 제약

| 늘 참인 조건 | 제약 |
| --- | --- |
| 둘이 있으면 안 됨 | 기본 키나 `unique`. 조건이 붙으면 부분 `unique` 인덱스 |
| 값이 비면 안 됨 | `notNull` |
| 가리키는 행이 있어야 함 | `references`. 다른 표의 ID를 담는 열에는 모두 적습니다 |
| 값이 범위를 넘으면 안 됨 | `check` |
| 정해진 값만 됨 | `text`의 `enum`과 `check`. `enum`은 코드의 타입만 좁힙니다 |
| 같은 요청이 두 번 와도 하나만 저장함(다시 누르기, 재시도) | 부르는 쪽이 정한 요청의 ID를 `unique` 열에 저장함 |

여러 행을 더해야 아는 조건은 제약으로 적지 못합니다.
그때는 그 행들이 가리키는 행을 잠근 뒤 더하고, 판단하고, 넣습니다(`service-open-transactions-only-in-services`).

### 제약에 걸린 결과

| 경우 | 처리 |
| --- | --- |
| 이미 있어서 넣지 못함이 정상인 결과 | 어느 제약인지 `target`에 적은 `onConflictDoNothing`으로 넣고, 돌아온 행이 없으면 service가 거절로 바꿉니다 |
| 고치다가 중복될 수 있음(이메일 바꾸기) | 먼저 읽어서 거절을 돌려줍니다. 그 사이에 생긴 중복은 제약이 막고 500이 됩니다 |
| 요청에서 온 ID가 가리키는 행이 없음 | 먼저 읽어서 거절을 돌려줍니다. `references`는 그 사이에 지워진 경우를 막습니다 |
| 넘으면 안 되는 값을 빼기 | `where`에 같은 조건을 적고, 바뀐 행이 없으면 service가 거절로 바꿉니다 |
| 코드가 맞으면 걸리지 않음 | 잡지 않습니다. 던진 오류가 500이 되고 기록됩니다 |

제약 이름이나 오류 코드를 읽어 거절로 바꾸는 `catch`는 쓰지 않습니다.
트랜잭션 안에서 오류가 나면 저장점으로 되돌리기 전에는 다음 문장이 실행되지 않습니다.

참고: [PostgreSQL 문서: `ON CONFLICT`와 `RETURNING`](https://www.postgresql.org/docs/current/sql-insert.html),
[Drizzle 문서: 인덱스와 제약](https://orm.drizzle.team/docs/indexes-constraints).

**Incorrect 1 (신청이 있는지 본 뒤에 넣어서 동시에 온 두 요청이 모두 통과합니다):**

<<< ../examples/database-guard-invariants-with-constraints/01-incorrect.ts

**Correct 1 (기본 키가 중복을 막고 넣지 못한 결과를 거절로 바꿉니다):**

<<< ../examples/database-guard-invariants-with-constraints/02-correct-1.ts

<<< ../examples/database-guard-invariants-with-constraints/02-correct-2.ts

<<< ../examples/database-guard-invariants-with-constraints/02-correct-3.ts

**Correct (음수가 되면 안 되는 개수와 가리키는 행을 표 정의에 적습니다):**

<<< ../examples/database-guard-invariants-with-constraints/03-correct-1.ts

<<< ../examples/database-guard-invariants-with-constraints/03-correct-2.ts
