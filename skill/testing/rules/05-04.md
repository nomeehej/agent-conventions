---
layer: brief
---

# 사전조건의 직접 준비와 검증할 여정의 실제 수행

사전조건은 fixture, API, 딥링크로 바로 만들고, 검증 대상인 클릭, 이동, URL 전달은 실제 UI와 앱 진입점을 통과합니다.

```mermaid
flowchart LR
	q1{"이 테스트가 검증하는<br>여정의 일부인가?"} -- 예 --> r1("실제 UI와<br>앱 진입점으로 수행")
	q1 -- 아니요 --> r2("fixture, API,<br>딥링크로 직접 준비")
```

목록에서 상세로 이동하는 계약이면 상세 URL을 바로 열어 대신하지 않습니다.
서버 로그인 자체가 대상이 아니면 매 테스트마다 로그인 UI를 반복하지 않습니다.
뒤로가기, 새로고침, 지속성이 대상이면 그 과정에서 필요한 저장소를 지우거나 라우터를 새로 만들지 않습니다.

참고: [Playwright 문서: 인증 상태 재사용](https://playwright.dev/docs/auth#basic-shared-account-in-all-tests),
[Playwright 문서: 사용자가 보는 동작을 테스트](https://playwright.dev/docs/best-practices#test-user-visible-behavior).

**Incorrect 1 (상세 URL로 바로 열어 목록 링크의 연결을 건너뜁니다):**

```ts
// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Then, When } from "@test/_fixture/scenario";

test("목록의 주문 링크로 상세에 진입합니다", async ({ page }) => {
	When("주문 order-1의 상세에 바로 진입합니다");
	await page.goto("/orders/order-1");

	Then("그 주문의 상세 화면이 표시됩니다");
	await expect(
		page.getByRole("heading", { name: "주문 order-1" }),
	).toBeVisible();
});
```

**Correct 1 (사전조건인 목록 URL부터 검증할 링크로 이동합니다):**

```ts
// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

test("목록의 주문 링크로 상세에 진입합니다", async ({ page }) => {
	Given("주문 목록을 열었습니다");
	await page.goto("/orders");

	When("주문 order-1의 링크를 누릅니다");
	await page.getByRole("link", { name: "주문 order-1", exact: true }).click();

	Then("그 주문의 상세 화면이 표시됩니다");
	await expect(
		page.getByRole("heading", { name: "주문 order-1" }),
	).toBeVisible();
});
```
