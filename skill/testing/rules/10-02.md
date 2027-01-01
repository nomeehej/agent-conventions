---
layer: full
readWhen: 테스트 DB나 대역을 준비할 때
---

# 서비스 전용 DB의 실제 엔진 실행과 테스트별 격리

서비스 혼자 쓰는 DB는 실제 엔진으로 올려 테스트마다 새 상태를 쓰고, 남의 서비스만 대체합니다.

## 판단 기준

| 의존 | 테스트에서 |
| --- | --- |
| 서비스가 혼자 쓰는 DB | 실제 엔진. 테스트마다 새 DB나 되돌린 상태 |
| 다른 팀이나 회사의 서비스 | 가짜 서버나 자기 래퍼의 대역. 답을 정하지 않은 요청은 실패 |
| 시간 | 날짜만 고정(3.2) |

## 엔진 선택

| 상황 | 엔진 |
| --- | --- |
| 제품의 DB를 프로세스 안에서 실행할 수 있음(SQLite, Postgres의 PGlite) | 프로세스 안에서 도는 엔진 |
| 여러 연결의 잠금처럼 그 엔진이 다루지 못하는 동작 | 그 테스트만 서버 엔진. 프로젝트 계약에 적습니다(1.6) |
| 제품의 DB를 프로세스 안에서 실행할 수 없음 | 서버 엔진 |

앱을 프로세스 안에서 조립하면 DB가 서버 엔진이어도 integration입니다.

## 새 DB 준비

migration은 실행마다 한 번 합니다.
테스트마다 migration을 마친 결과에서 새 DB를 받습니다.
DB를 여는 fixture가 테스트 뒤에 닫는 일도 맡습니다(3.3).
새 DB를 받는 방법은 위에서 정한 엔진에 따라 다릅니다.

| 엔진 | 새 DB를 받는 방법 |
| --- | --- |
| 프로세스 안에서 도는 엔진 | migration을 마친 상태를 떠 두었다가 테스트마다 엽니다 |
| 서버 엔진 | 틀이 되는 DB를 복제하거나 트랜잭션을 되돌립니다 |

참고: [Vladimir Khorikov: 프로세스 밖의 의존 가운데 mock으로 바꿀
것](https://enterprisecraftsmanship.com/posts/when-to-mock/),
[PGlite 문서: dumpDataDir와 loadDataDir](https://pglite.dev/docs/api).

**Incorrect 1 (조회 함수를 `vi.mock`으로 바꿔서 쿼리가 실행되지 않습니다):**

```ts
// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test, vi } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { Given, Then, When } from "@test/_fixture/scenario";
import { signIn } from "@test/_fixture/sign-in";

import { createApp } from "@/app";
import { orderListSchema } from "@/module/order/order.schema";

vi.mock("@/module/order/_query/load-orders", () => ({
	loadOrders: vi.fn().mockResolvedValue([{ id: "order-1", status: "paid" }]),
}));

let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	app = createApp(await createTestDatabase());
});

test("결제한 주문만 돌려줍니다", async () => {
	Given("kim이 로그인했습니다");
	const cookie = await signIn(app, "kim");

	When("결제한 주문만 조회합니다");
	const response = await app.request("/orders?status=paid", { headers: { cookie } });

	Then("결제한 주문 하나를 받습니다");
	const body: unknown = await response.json();
	orderListSchema.parse(body);
	expect(body).toStrictEqual({ orders: [{ id: "order-1", status: "paid" }] });
});
```

**Correct 1 (실제 DB에 사례가 쓰는 주문을 넣고 조회합니다):**

```ts
// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { saveTestOrder } from "@test/_fixture/save-test-order";
import { Given, Then, When } from "@test/_fixture/scenario";
import { signIn } from "@test/_fixture/sign-in";

import type { TestDatabase } from "@test/_fixture/create-test-database";

import { createApp } from "@/app";
import { orderListSchema } from "@/module/order/order.schema";

let database: TestDatabase;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	database = await createTestDatabase();
	app = createApp(database);
});

test("결제한 주문만 돌려줍니다", async () => {
	Given("kim에게 결제한 주문과 취소한 주문이 하나씩 있고, kim이 로그인했습니다");
	await saveTestOrder(database, { id: "order-1", owner: "kim", status: "paid" });
	await saveTestOrder(database, { id: "order-2", owner: "kim", status: "canceled" });
	const cookie = await signIn(app, "kim");

	When("결제한 주문만 조회합니다");
	const response = await app.request("/orders?status=paid", { headers: { cookie } });

	Then("결제한 주문 하나를 받습니다");
	const body: unknown = await response.json();
	orderListSchema.parse(body);
	expect(body).toStrictEqual({ orders: [{ id: "order-1", status: "paid" }] });
});
```
