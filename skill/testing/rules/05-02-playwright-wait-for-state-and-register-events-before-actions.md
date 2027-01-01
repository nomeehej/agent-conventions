---
layer: brief
---

# 화면 상태 대기와 액션 전 이벤트 대기 등록

화면 상태는 `await expect`의 재시도 matcher로 기다리고, 요청, 다운로드, 팝업은 액션 전에 대기를 등록합니다.
sleep, `networkidle`, `force`로 대신하지 않으며 그 밖의 값은 `expect.poll`로 기다립니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"놓칠 수 있는<br>이벤트인가?"} -- 예 --> r1("액션 전 등록,<br>액션 뒤 await")
	q1 -- 아니요 --> q2{"web-first matcher가<br>없는 관측값인가?"} -- 예 --> r2("상한 있는<br>expect.poll")
	q2 -- 아니요 --> q3{"준비 이벤트 없는<br>canvas인가?"} -- 예 --> r3("렌더 완료 신호나<br>안정 조건과 시간 상한")
	q3 -- 아니요 --> r4("locator, page의<br>재시도 matcher")
```

## 상태 대기

표시, 문구, 개수, URL은 그 locator나 page의 재시도 matcher로 기다립니다.
web-first matcher가 없는 관측값은 상한이 있는 `expect.poll`로 기다립니다.
준비 이벤트가 없는 canvas는 렌더 완료 신호나 안정된 관측 조건에 시간 상한을 두고 기다립니다.
임의의 sleep, `networkidle`, `force` 옵션으로 준비 상태를 대신하지 않습니다.
`expect.poll`과 `toPass`의 `intervals`는 안정화에 필요한 반복 간격입니다.
제품이 정한 지연 시간(2초 안에 사라져야 하는 조건 등)은 그 값을 `timeout`으로 적은 별도 단언으로 둡니다.
실패하면 마지막 관측값이 남도록 단언 메시지를 씁니다.

## 이벤트 등록

`page.waitForEvent`, `page.waitForResponse`가 돌려준 Promise를 액션 전에 만들고 액션 뒤에 `await`합니다.
액션 뒤에 등록하면 그 사이에 끝난 이벤트를 놓칠 수 있습니다.

참고: [Playwright 문서: web-first 단언](https://playwright.dev/docs/best-practices#use-web-first-assertions),
[Playwright 문서: 이벤트를 액션 전에 기다리기](https://playwright.dev/docs/events#waiting-for-event),
[Martin Fowler: 비동기 테스트에서 sleep을 넣는 실수](https://martinfowler.com/articles/nonDeterminism.html).

**Incorrect 1 (고정 시간 뒤에 한 번만 문구를 읽습니다):**

```ts
// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Then, When } from "@test/_fixture/scenario";

test("조회가 끝나면 완료 문구가 표시됩니다", async ({ page }) => {
	When("주문 화면에 진입하고 1초를 기다립니다");
	await page.goto("/orders");
	await page.waitForTimeout(1000);

	Then("조회 완료 문구가 표시됩니다");
	expect(await page.getByRole("status").textContent()).toBe("조회했습니다");
});
```

**Correct 1 (문구가 계약을 만족할 때까지 제한 시간 안에서 재시도합니다):**

```ts
// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Then, When } from "@test/_fixture/scenario";

test("조회가 끝나면 완료 문구가 표시됩니다", async ({ page }) => {
	When("주문 화면에 진입합니다");
	await page.goto("/orders");

	Then("조회 완료 문구가 표시됩니다");
	await expect(page.getByRole("status")).toHaveText("조회했습니다");
});
```

**Correct (액션 전에 등록한 대기로 다운로드 이벤트를 놓치지 않습니다):**

```ts
// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

test("다운로드를 클릭하면 주문 파일을 받습니다", async ({ page }) => {
	Given("주문 목록을 열었습니다");
	await page.goto("/orders");

	When("다운로드 버튼을 누릅니다");
	const pendingDownload = page.waitForEvent("download");
	await page.getByRole("button", { name: "다운로드", exact: true }).click();
	const download = await pendingDownload;

	Then("orders.xlsx 파일을 받습니다");
	expect(download.suggestedFilename()).toBe("orders.xlsx");
});
```
