---
layer: brief
checkedBy: `check.ts --rule 5.1`(조작할 요소를 `last`, `nth`, CSS 클래스로 고른 코드)
---

# 의미와 소유 구역 기준의 Playwright locator 선택

locator는 role과 이름, label로 찾아 소유 구역으로 좁히고, `last`, `nth`, CSS 클래스로 선택하지 않습니다.
다른 이름에 포함된 이름은 `exact: true`로 구분하며, 순서가 계약인 행과 셀은 인덱스,
의미로 못 찾는 요소는 test id를 씁니다.


```mermaid
flowchart LR
	q1{"role, label, 텍스트로<br>찾을 수 있는가?"} -- 아니요 --> r1("명시적인 test id")
	q1 -- 예 --> q2{"같은 이름이<br>여럿인가?"} -- 아니요 --> r2("그 locator")
	q2 -- 예 --> q3{"순서 자체가 계약인<br>행과 셀인가?"} -- 예 --> r3("인덱스")
	q3 -- 아니요 --> r4("정확한 이름과<br>소유 구역으로 좁힘")
```

- `getByRole`의 `name`은 부분 일치입니다. 다른 요소의 이름에 포함되면 `exact: true`로 정확한 이름을 씁니다.
- 순서 자체가 계약인 행과 셀에는 인덱스를 사용할 수 있습니다.
- 텍스트나 의미로 찾을 수 없는 canvas 등에는 명시적인 test id를 사용합니다.
- CSS 클래스와 좌표는 스타일이나 렌더 위치 자체를 검사할 때만 씁니다. 일반 클릭의 기본 선택자로 삼지 않습니다.
- 키보드와 포커스가 계약인 요소는 그 조작으로도 확인합니다.

참고: [Playwright 문서: locator의 role, 이름, test id](https://playwright.dev/docs/locators),
[Testing Library 문서: 쿼리 우선순위](https://testing-library.com/docs/queries/about#priority),
[Testing Library 문서: 지도 원칙](https://testing-library.com/docs/guiding-principles/).

**Incorrect 1 (클래스와 마지막 버튼이라는 우연한 순서로 선택합니다):**

```ts
// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

test("저장하면 완료 안내가 표시됩니다", async ({ page }) => {
	Given("주문 등록 모달을 열었습니다");
	await page.goto("/orders/new");

	When("주문을 저장합니다");
	await page.locator(".MuiDialog-root button").last().click();

	Then("저장 완료 안내가 표시됩니다");
	await expect(page.getByRole("status")).toHaveText("저장했습니다");
});
```

**Correct 1 (이름 붙은 모달 안에서 저장 버튼을 선택합니다):**

```ts
// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

test("저장하면 완료 안내가 표시됩니다", async ({ page }) => {
	Given("주문 등록 모달을 열었습니다");
	await page.goto("/orders/new");

	When("주문을 저장합니다");
	await page
		.getByRole("dialog", { name: "주문 등록" })
		.getByRole("button", { name: "저장", exact: true })
		.click();

	Then("저장 완료 안내가 표시됩니다");
	await expect(page.getByRole("status")).toHaveText("저장했습니다");
});
```
