---
title: Keep Queries Free of Judgment
titleKo: 판단 없이 행만 다루는 query
impact: HIGH
impactDescription: 같은 행을 다루는 query를 여러 동작이 안심하고 함께 씁니다
appliesWhen:
  - "`_query`에 함수를 만들거나 고칠 때"
  - SQL에 요청에서 온 값을 넣거나 조건을 선택적으로 붙일 때
reviewWith: layer-keep-judgments-in-pure-functions, service-open-transactions-only-in-services
tags: database, query, drizzle, security
---

## Keep Queries Free of Judgment

**Impact: HIGH (같은 행을 다루는 query를 여러 동작이 안심하고 함께 씁니다)**

query는 받은 `database`로 SQL을 실행하고 행, 개수, 있는지를 돌려줍니다.
되는지 안 되는지는 정하지 않습니다.
판단이 든 query는 그 판단이 필요 없는 동작에서 쓸 수 없습니다.

### 돌려주는 값

| query | 돌려주는 값 |
| --- | --- |
| `find` | 행 하나 또는 `undefined` |
| `load` | 행의 배열. 없으면 빈 배열 |
| `lock` | 하나를 잠그면 `find`처럼, 여럿을 잠그면 `load`처럼 |
| `has`, `count`, `sum` | 참과 거짓, 개수, 합계 |
| `save`, `remove` | 없음. 바뀐 행이 필요하면 `returning()`의 행 |

`{status: "…"}`는 돌려주지 않습니다.
행이 없다는 뜻의 `undefined`를 거절로 바꾸는 것은 service입니다.

### 조건과 문장

| 경우 | 처리 |
| --- | --- |
| 고칠 문장의 `where` 하나로 적을 수 있는 조건(`count + change >= 0`) | `where`에 적습니다. 바뀐 행이 없으면 `undefined`를 돌려줍니다 |
| 읽은 값으로 갈려서 다른 문장을 실행함 | service로 옮깁니다 |
| 늘 함께 넣는 행(주문과 그 줄) | 한 query에 두고 `Transaction`을 받습니다. 줄만 넣는 동작이 따로 있으면 줄의 query를 나누고 service가 둘을 부릅니다 |
| 더하고 세고 묶는 계산 | 행을 모두 읽어 와야 하면 SQL에서 합니다. 이미 읽은 행이면 function에서 합니다 |
| 읽는 query의 선택 조건 | 됩니다. `undefined`인 조건은 빠집니다 |
| 볼 수 있는 범위를 좁히는 조건 | 선택으로 받지 않습니다. `owner: string \| undefined`로 받아 부르는 쪽이 꼭 적게 합니다 |
| 고치거나 지우는 문장의 선택 조건 | 쓰지 않습니다. 값이 비면 `where`가 사라져서 표 전체가 바뀝니다 |

### 요청에서 온 값

| 넣을 값 | 방법 |
| --- | --- |
| 비교하거나 저장할 값 | `eq(…)`이나 `sql` 템플릿의 `${…}`에 넣습니다. 매개변수로 전달됩니다 |
| 정렬할 열, 방향 | 정해진 이름만 받고 분기로 열을 선택합니다 |
| `sql.raw` | 쓰지 않습니다. 글자를 그대로 SQL에 끼웁니다 |

참고: [Drizzle 문서: `sql` 템플릿과 `sql.raw`](https://orm.drizzle.team/docs/sql).

**Incorrect 1 (query가 트랜잭션을 열고 거절의 까닭을 돌려줍니다):**

<<< ../examples/database-keep-queries-free-of-judgment/01-incorrect.ts

**Correct 1 (행의 상태만 바꾸고 판단은 부르는 쪽에 둡니다):**

<<< ../examples/database-keep-queries-free-of-judgment/02-correct.ts

**Incorrect 2 (`productId`가 비면 모든 신청이 지워집니다):**

<<< ../examples/database-keep-queries-free-of-judgment/03-incorrect.ts

**Correct 2 (지울 대상을 반드시 받습니다):**

<<< ../examples/database-keep-queries-free-of-judgment/04-correct.ts

**Incorrect 3 (요청에서 온 글자를 SQL에 그대로 끼웁니다):**

<<< ../examples/database-keep-queries-free-of-judgment/05-incorrect.ts

**Correct 3 (정해진 이름만 받고 열은 코드가 선택합니다):**

<<< ../examples/database-keep-queries-free-of-judgment/06-correct.ts
