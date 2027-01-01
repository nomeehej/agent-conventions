---
layer: brief
---

# 응답 계약의 스키마 확인과 생성 명세 비교

응답 본문은 라우트의 스키마로 읽어 확인한 뒤 읽기 전의 본문 전체를 비교하며(상태를 다시 읽은 본문은 볼 필드만),
타입 단언으로 읽지 않습니다.
생성한 API 명세는 커밋하고 재생성 결과가 다르면 실패시킵니다.

| 본문을 읽는 방법 | 놓치는 변경 |
| --- | --- |
| 타입 단언 | 빠진 필드 |
| 본문의 일부만 비교 | 더해진 필드 |
| 모르는 필드를 지우는 스키마로 읽은 값만 비교 | 더해진 필드 |

응답 계약을 보는 단언은 본문을 스키마로 읽은 다음 읽기 전의 본문 전체를 비교합니다.
남은 상태를 보려고 다시 읽은 본문은 스키마로 읽은 값에서 볼 필드만 비교합니다.

클라이언트가 이 명세에서 타입과 mock을
생성하면(6.4) 서버와 화면이 같은 계약을 봅니다.

참고: [Svix: 커밋한 OpenAPI 명세와 생성 결과의
비교](https://www.svix.com/blog/robust-apis-through-openapi-generation/).

**Incorrect 1 (본문을 타입 단언으로 읽고 일부만 봅니다):**

```ts
// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { Given, Then, When } from "@test/_fixture/scenario";
import { signIn } from "@test/_fixture/sign-in";

import { createApp } from "@/app";

import type { Order } from "@/module/order/order.schema";

let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	app = createApp(await createTestDatabase());
});

test("주문을 만들면 201과 만든 주문을 돌려줍니다", async () => {
	Given("kim이 로그인했습니다");
	const cookie = await signIn(app, "kim");

	When("주문을 만듭니다");
	const response = await app.request("/orders", {
		method: "POST",
		headers: { "content-type": "application/json", cookie },
		body: JSON.stringify({ productId: "product-1", quantity: 2 }),
	});

	Then("201과 상품이 같은 주문을 받습니다");
	expect(response.status).toBe(201);
	const order = (await response.json()) as Order;
	expect(order).toMatchObject({ productId: "product-1" });
});
```

**Correct 1 (스키마로 읽고 본문 전체를 비교합니다):**

```ts
// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { Given, Then, When } from "@test/_fixture/scenario";
import { signIn } from "@test/_fixture/sign-in";

import { createApp } from "@/app";
import { orderSchema } from "@/module/order/order.schema";

let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	app = createApp(await createTestDatabase());
});

test("주문을 만들면 201과 만든 주문을 돌려줍니다", async () => {
	Given("kim이 로그인했습니다");
	const cookie = await signIn(app, "kim");

	When("주문을 만듭니다");
	const response = await app.request("/orders", {
		method: "POST",
		headers: { "content-type": "application/json", cookie },
		body: JSON.stringify({ productId: "product-1", quantity: 2 }),
	});

	Then("201과 스키마에 맞는 주문을 받습니다");
	expect(response.status).toBe(201);
	const body: unknown = await response.json();
	orderSchema.parse(body);
	expect(body).toStrictEqual({ id: expect.any(String), productId: "product-1", quantity: 2, status: "placed" });
});
```
