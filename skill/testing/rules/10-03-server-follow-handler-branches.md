---
layer: full
readWhen: 서버 사례를 정할 때
---

# HTTP 엔드포인트의 처리 분기별 사례 구성

엔드포인트 사례는 처리 분기(성공, 권한 규칙, 입력 검증 하나, 없는 대상, 상태 거절, 부수 효과)마다 하나씩 둡니다.
입력 조합은 판정하는 함수의 unit 테스트에서 보며, 권한 사례에는 막히는 쪽을 둡니다.

엔드포인트의 사례는 그 처리가 갈리는 분기마다 하나씩 둡니다.
요청 스키마의 unit 테스트는 적은 조건마다 거절 하나와 경계에서 통과하는 값을 봅니다.
범위, 길이, 형식, 필드 사이의 관계가 그 조건입니다.
엔드포인트에는 그 판정이 응답까지 이어지는지 보는 사례 하나만 둡니다.

| 분기 | 사례 |
| --- | --- |
| 성공 | 하나. 응답과 남은 상태 |
| 권한 | 규칙마다 하나. 로그인하지 않은 요청, 권한이 없는 역할, 남의 대상 |
| 입력 검증 | 대표 실패 하나. 거절한 응답과, 저장된 것이 없는 것을 함께 봅니다 |
| 없는 대상 | 하나 |
| 상태 때문에 거절 | 경우마다 하나 |
| 부수 효과 | 효과마다 하나 |

성공할 때 나는 효과는 성공 사례에서 함께 단언할 수 있습니다(2.1).

권한과 DB가 있어야 성립하는 검증(중복, 참조)은 엔드포인트에 둡니다.
아래 층에서 볼 수 없기 때문입니다.
권한 사례에는 막히는 쪽을 꼭 둡니다.
막히는 쪽이 없으면 권한 확인을 지워도 테스트가 통과합니다.

## 직접 부르는 service

| 대상 | 시작하는 것 |
| --- | --- |
| 엔드포인트가 부르는 service와 query | 엔드포인트. 따로 테스트하지 않습니다 |
| 타이머와 스크립트만 부르는 service | service. 실제 DB를 넘겨 직접 부릅니다 |
| 동시에 온 요청의 잠금과 중복 | service. 같은 호출 둘을 동시에 보냅니다. 엔진은 10.2가 정합니다 |
| 순수한 판정 함수 | 함수. unit입니다 |

## 사례의 수

사례의 수는 분기의 수를 따릅니다.
엔드포인트마다 정한 수는 없습니다(2.4).

참고: [OWASP: 대상 수준의 권한 확인과 그
테스트](https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/),
[PostHog: 동작이 보이는 가장 낮은 층
선택](https://raw.githubusercontent.com/PostHog/posthog/master/.agents/skills/writing-tests/SKILL.md).

**Incorrect 1 (수량의 조합을 HTTP 경계에서 되풀이하고 권한은 보지 않습니다):**

```ts
// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { Given, Then, When } from "@test/_fixture/scenario";
import { signIn } from "@test/_fixture/sign-in";

import { createApp } from "@/app";

let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	app = createApp(await createTestDatabase());
});

test.each([0, -1, 1.5, 1001, 100_000])("수량 %s는 400입니다", async (quantity) => {
	Given("kim이 로그인했습니다");
	const cookie = await signIn(app, "kim");

	When(`수량이 ${quantity}인 주문을 만듭니다`);
	const response = await app.request("/orders", {
		method: "POST",
		headers: { "content-type": "application/json", cookie },
		body: JSON.stringify({ productId: "product-1", quantity }),
	});

	Then("400을 받습니다");
	expect(response.status).toBe(400);
});
```

**Correct 1 (수량의 조합은 스키마의 테스트가 보고 엔드포인트는 판정의 연결 하나와 권한을 봅니다):**

```ts
// src/module/order/order.schema.test.ts
import { expect, test } from "vitest";

import { placeOrderSchema } from "@/module/order/order.schema";

test.each([
	{ quantity: 0, valid: false },
	{ quantity: 1, valid: true },
	{ quantity: 1.5, valid: false },
	{ quantity: 1000, valid: true },
	{ quantity: 1001, valid: false },
])("수량 $quantity의 검증 결과는 $valid입니다", (input) => {
	const result = placeOrderSchema.safeParse({ productId: "product-1", quantity: input.quantity });

	expect(result.success).toBe(input.valid);
});
```
```ts
// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { saveTestOrder } from "@test/_fixture/save-test-order";
import { Given, Then, When } from "@test/_fixture/scenario";
import { signIn } from "@test/_fixture/sign-in";

import type { TestDatabase } from "@test/_fixture/create-test-database";

import { createApp } from "@/app";
import { orderListSchema, orderSchema } from "@/module/order/order.schema";

let database: TestDatabase;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	database = await createTestDatabase();
	app = createApp(database);
});

test("수량이 범위를 벗어난 주문은 400입니다", async () => {
	Given("kim이 로그인했습니다");
	const cookie = await signIn(app, "kim");

	When("수량이 0인 주문을 만듭니다");
	const response = await app.request("/orders", {
		method: "POST",
		headers: { "content-type": "application/json", cookie },
		body: JSON.stringify({ productId: "product-1", quantity: 0 }),
	});

	Then("400을 받고, 주문은 만들어지지 않습니다");
	expect(response.status).toBe(400);
	const list = await app.request("/orders", { headers: { cookie } });
	expect(orderListSchema.parse(await list.json()).orders).toStrictEqual([]);
});

test("남의 주문은 취소할 수 없습니다", async () => {
	Given("kim이 주문했고, kim과 lee가 로그인했습니다");
	await saveTestOrder(database, { id: "order-1", owner: "kim", status: "placed" });
	const ownerCookie = await signIn(app, "kim");
	const otherCookie = await signIn(app, "lee");

	When("lee가 kim의 주문을 취소합니다");
	const response = await app.request("/orders/order-1", { method: "DELETE", headers: { cookie: otherCookie } });

	Then("403을 받고, kim의 주문은 그대로 남아 있습니다");
	expect(response.status).toBe(403);
	const read = await app.request("/orders/order-1", { headers: { cookie: ownerCookie } });
	expect(orderSchema.parse(await read.json()).status).toBe("placed");
});
```
