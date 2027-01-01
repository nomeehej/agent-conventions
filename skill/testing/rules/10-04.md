---
layer: brief
---

# 엔드포인트의 응답, 남은 상태, 밖으로 나간 호출 확인

응답의 상태 코드와 본문, 남은 상태(읽는 API가 없을 때만 DB), 밖으로 나간 호출을 확인하고,
거절 사례는 상태가 그대로인지 봅니다.
준비 단계에서 보낸 요청도 상태 코드를 단언합니다.

준비가 실패한 테스트가 다른 이유로 통과하지 않게 하기 위해서입니다.

참고: [Yoni Goldberg: 백엔드 흐름의 결과
다섯](https://github.com/goldbergyoni/nodejs-testing-best-practices),
[Zulip: 응답과 요청 뒤 서버의 상태
확인](https://raw.githubusercontent.com/zulip/zulip/main/docs/testing/philosophy.md),
[Strapi: 준비 요청의 상태 코드
단언](https://raw.githubusercontent.com/strapi/strapi/develop/tests-next/api/README.md).

**Incorrect 1 (상태 코드만 봅니다):**

```ts
// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { saveTestOrder } from "@test/_fixture/save-test-order";
import { Given, Then, When } from "@test/_fixture/scenario";
import { signIn } from "@test/_fixture/sign-in";

import type { TestDatabase } from "@test/_fixture/create-test-database";

import { createApp } from "@/app";

let database: TestDatabase;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	database = await createTestDatabase();
	app = createApp(database);
});

test("주문을 취소합니다", async () => {
	Given("kim이 주문했고, 로그인했습니다");
	await saveTestOrder(database, { id: "order-1", owner: "kim", status: "placed" });
	const cookie = await signIn(app, "kim");

	When("kim이 그 주문을 취소합니다");
	const response = await app.request("/orders/order-1", { method: "DELETE", headers: { cookie } });

	Then("204를 받습니다");
	expect(response.status).toBe(204);
});
```

**Correct 1 (응답, API로 다시 읽은 주문, 가짜 메일 서버가 받은 메일을 봅니다):**

```ts
// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { mailServer } from "@test/_fixture/mail-server";
import { saveTestOrder } from "@test/_fixture/save-test-order";
import { Given, Then, When } from "@test/_fixture/scenario";
import { signIn } from "@test/_fixture/sign-in";

import type { TestDatabase } from "@test/_fixture/create-test-database";

import { createApp } from "@/app";
import { orderSchema } from "@/module/order/order.schema";

let database: TestDatabase;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	database = await createTestDatabase();
	app = createApp(database);
});

test("주문을 취소하면 주문의 상태가 바뀌고 취소 메일이 나갑니다", async () => {
	Given("kim이 주문했고, 로그인했습니다");
	await saveTestOrder(database, { id: "order-1", owner: "kim", status: "placed" });
	const cookie = await signIn(app, "kim");

	When("kim이 그 주문을 취소합니다");
	const response = await app.request("/orders/order-1", { method: "DELETE", headers: { cookie } });

	Then("204를 받고, 주문이 취소 상태로 바뀌고, 취소 메일이 하나 나갑니다");
	expect(response.status).toBe(204);
	const read = await app.request("/orders/order-1", { headers: { cookie } });
	expect(orderSchema.parse(await read.json()).status).toBe("canceled");
	expect(mailServer.sent).toStrictEqual([{ to: "kim@example.com", template: "order-canceled" }]);
});
```
