---
layer: brief
checkedBy: `check.ts --rule 10.1`(앱을 조립한 테스트가 연 HTTP 포트, handler의 직접 호출)
---

# HTTP 엔드포인트 테스트의 프로세스 안 앱 조립과 호출

엔드포인트 테스트는 앱을 테스트 안에서 조립해 `app.request`처럼 프로세스 안에서 호출하며,
handler를 직접 부르지 않습니다.

포트를 여는 테스트는 포트, 프로세스, 전송 자체가 대상일 때만 씁니다.
그 테스트의 층은 1.1이 정합니다.
앱을 만드는 함수가 DB 같은 의존을 인자로 받으면 테스트마다 새 앱을 조립할 수 있습니다.
handler 함수를 직접 부르는 테스트는 엔드포인트의 테스트로 보지 않습니다.
라우팅과 미들웨어가 빠지기 때문입니다.
이 장의 예시는 Hono와 Vitest로 씁니다.
다른 프레임워크에서는 `app.request` 대신 그 프레임워크가 주는 프로세스 안 호출을 씁니다.

참고: [Hono 문서: Testing](https://hono.dev/docs/guides/testing),
[NestJS 문서: End-to-end testing](https://docs.nestjs.com/fundamentals/testing#end-to-end-testing).

**Incorrect 1 (포트를 열고 네트워크로 요청합니다. 포트가 겹치면 실패하고 서버를 닫는 일도 테스트가 맡습니다):**

```ts
// src/module/order/order.route.integration.test.ts
import { serve } from "@hono/node-server";
import { afterEach, beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { Given, Then, When } from "@test/_fixture/scenario";
import { signIn } from "@test/_fixture/sign-in";

import { createApp } from "@/app";
import { orderListSchema } from "@/module/order/order.schema";

let app: ReturnType<typeof createApp>;
let server: ReturnType<typeof serve>;

beforeEach(async () => {
	app = createApp(await createTestDatabase());
	server = serve({ fetch: app.fetch, port: 4010 });
});

afterEach(() => {
	server.close();
});

test("주문이 없으면 빈 목록을 돌려줍니다", async () => {
	Given("kim이 로그인했습니다");
	const cookie = await signIn(app, "kim");

	When("주문 목록을 조회합니다");
	const response = await fetch("http://localhost:4010/orders", { headers: { cookie } });

	Then("200과 빈 목록을 받습니다");
	expect(response.status).toBe(200);
	const body: unknown = await response.json();
	orderListSchema.parse(body);
	expect(body).toStrictEqual({ orders: [] });
});
```

**Correct 1 (테스트마다 앱을 조립하고 `app.request`로 부릅니다):**

```ts
// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { Given, Then, When } from "@test/_fixture/scenario";
import { signIn } from "@test/_fixture/sign-in";

import { createApp } from "@/app";
import { orderListSchema } from "@/module/order/order.schema";

let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	app = createApp(await createTestDatabase());
});

test("주문이 없으면 빈 목록을 돌려줍니다", async () => {
	Given("kim이 로그인했습니다");
	const cookie = await signIn(app, "kim");

	When("주문 목록을 조회합니다");
	const response = await app.request("/orders", { headers: { cookie } });

	Then("200과 빈 목록을 받습니다");
	expect(response.status).toBe(200);
	const body: unknown = await response.json();
	orderListSchema.parse(body);
	expect(body).toStrictEqual({ orders: [] });
});
```
