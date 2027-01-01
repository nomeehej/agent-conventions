---
layer: full
readWhen: 비면 안 되는 열이나 제약을 더할 때, 열이나 표를 바꾸거나 지울 때
---

# 앞 버전의 코드와 함께 도는 단계로 나눈 표 변경

표 변경은 지금 도는 코드가 그대로 도는 단계로 나눠 배포하고, migration은 새 코드보다 먼저 적용합니다.
이름과 타입은 새 열에 함께 쓰기, 채우고 읽기, 옛 열을 코드에서 빼기, 지우기의 차례로 바꾸며, 적용한 migration은 고치지
않습니다.

배포하는 동안에는 앞 버전과 새 버전의 코드가 같은 DB를 함께 씁니다.

## 변경마다의 단계

| 변경 | 단계 |
| --- | --- |
| 표 더하기, 비어도 되는 열 더하기, 상수 기본값이 있는 열 더하기 | 한 번에 합니다 |
| 비면 안 되는 열 더하기 | 비어도 되게 더하고 쓰기 시작 → 지난 행을 채움 → `NOT NULL` |
| 이름 바꾸기, 타입 바꾸기 | 새 열을 더하고 둘 다 씀 → 지난 행을 채우고 새 열을 읽음 → 옛 열을 코드에서 뺌 → 지움 |
| 지우기 | 읽고 쓰는 코드와 표 정의에서 뺌 → 지움 |
| 제약 더하기 | 어긋난 값을 쓰지 않는 코드를 배포함 → 지난 행을 고침 → 제약을 더함. 행이 많으면 `NOT VALID`로 더함 → `VALIDATE` |

화살표로 나뉜 칸 하나가 배포 하나입니다.
배포마다 migration을 새 코드보다 먼저 적용합니다.
다음 배포는 앞 배포의 코드만 돌고 있는 것을 본 뒤에 시작합니다. 둘이 한꺼번에 나가면 나눈 뜻이 없습니다.
지운 뒤에는 바로 앞 배포까지만 되돌릴 수 있습니다.
비면 안 되는 열을 코드에서 뺄 때는 같은 배포에서 `NOT NULL`을 풉니다.
풀지 않으면 그 열을 모르는 새 코드가 행을 넣지 못합니다.

멈추고 바꾸는 서버는 앞 버전이 함께 돌지 않으므로 이름과 타입을 한 번에 바꿔도 됩니다.
지우는 단계는 그때도 따로 둡니다.

## 표 정의와 열

Drizzle의 `select()`, `insert()`, `returning()`은 표 정의의 모든 열을 SQL에 적습니다.
쓰지 않는 열도 표 정의에 남아 있으면, 그 열을 지우는 순간 돌고 있던 코드의 모든 쿼리가 실패합니다.
그래서 지우기 전 배포에서 표 정의의 열을 먼저 뺍니다.
도구가 그때 만들어 주는 migration은 `DROP COLUMN` 문장만 빼고 스냅샷과 함께 남깁니다.
스냅샷이 코드와 같아야 다음에 만드는 다른 migration에 지우는 문장이 섞이지 않습니다.
지우는 문장은 다음 배포에서 빈 migration(`drizzle-kit generate --custom`)에 적습니다.

## 행이 많은 표

지난 행을 채우는 문장과 제약을 더하는 문장은 다른 배포에 둡니다.
한 트랜잭션에 있으면 채우면서 잠근 행을 쥔 채 표 전체의 잠금을 기다려서 도는 요청과 서로 막습니다.
`check`와 외래 키는 `NOT VALID`로 더하고 다음 배포에서 `VALIDATE CONSTRAINT`로 확인합니다.
따로 하면 확인하는 동안 읽기와 쓰기가 멈추지 않습니다.
밀린 migration은 한 트랜잭션으로 실행되므로 파일만 나누면 소용없습니다.

## 파일

| 대상 | 기준 |
| --- | --- |
| 표 정의 | 표 하나에 `database/table/<표>.table.ts` 하나 |
| migration | 표 정의에서 도구로 만들고 만든 SQL을 읽습니다. 지난 행을 채우는 문장은 손으로 더합니다 |
| 이미 적용한 migration | 고치지 않습니다. 바로잡는 것도 새 파일로 합니다 |
| 데이터를 버리는 migration | 다른 변경과 섞지 않고 따로 배포합니다. 사라지는 행의 수를 먼저 보고 변경 설명에 적습니다 |

참고: [Martin Fowler: Parallel Change](https://martinfowler.com/bliki/ParallelChange.html),
[PostgreSQL 문서: `NOT VALID`와 `VALIDATE CONSTRAINT`](https://www.postgresql.org/docs/18/sql-altertable.html).

**Incorrect 1 (열의 이름을 한 번에 바꿔서 배포하는 동안 앞 버전의 쿼리가 실패합니다):**

```text
배포 하나에 함께 나가는 것

0007_rename_owner.sql
  ALTER TABLE "order" RENAME COLUMN "owner" TO "customer_id";

order.table.ts
  owner → customerId
```

**Correct 1 (배포 넷으로 나누어 어느 때든 앞 버전과 새 버전이 함께 돌아갑니다):**

```text
배포 1: 새 열을 더하고 두 열에 함께 씁니다
  0007_add_customer_id.sql      ALTER TABLE "order" ADD COLUMN "customer_id" text REFERENCES "user" ("id");
  save-order.ts                 owner와 customer_id에 씁니다

배포 2: 지난 행을 채우고 새 열을 읽습니다
  0008_fill_customer_id.sql     UPDATE "order" SET "customer_id" = "owner" WHERE "customer_id" IS NULL;
  find-order.ts, load-orders.ts customer_id로 찾습니다. save-order.ts는 아직 두 열에 씁니다

배포 3: 옛 열을 코드에서 뺍니다
  0009_require_customer_id.sql  ALTER TABLE "order" ALTER COLUMN "customer_id" SET NOT NULL;
  0010_relax_owner.sql          ALTER TABLE "order" ALTER COLUMN "owner" DROP NOT NULL;
                                도구가 적은 DROP COLUMN을 이 문장으로 바꾸고 스냅샷은 그대로 둡니다
  order.table.ts, save-order.ts 표 정의와 쓰는 곳에서 owner를 뺍니다

배포 4: 어느 코드에도 없는 열을 지웁니다
  0011_drop_owner.sql           ALTER TABLE "order" DROP COLUMN "owner";
```
