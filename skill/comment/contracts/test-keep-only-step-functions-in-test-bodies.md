# Keep Only Step Functions in Test Bodies

**Impact: MEDIUM (테스트의 단계가 코드와 실행 보고서에 같은 문장으로 남습니다)**

테스트의 본문에는 주석을 두지 않습니다.
준비, 실행, 확인의 단계는 `Given`, `When`, `Then` 함수로 적습니다.

| 파일 | 주석 |
| --- | --- |
| 테스트의 본문 | 두지 않습니다. 확인하는 동작은 테스트의 이름에 적습니다 |
| 테스트 데이터, 모의 서버, 도우미 함수 | 다른 파일과 같은 상자를 둡니다 |

- `test(…)`와 `describe(…)`의 위에는 상자를 두지 않습니다.
- `test.use(…)` 같은 설정에 제약이 있으면 그 설정의 위에 상자를 둡니다.
- 단계 함수를 어디에 두고 언제 쓰는지는 프로젝트의 테스트 규칙이 정합니다.

**Requires selected:** `place-write-comments-only-in-boxes` (함께 적용)

**Incorrect 1 (시작하는 상태를 주석으로 적습니다):**

```ts
import {Given, Then, When} from "@test/_fixture/scenario";
import {expect, test} from "@test/_fixture/test";

test("배송 정보의 제목을 클릭하면 내용이 표시됩니다", async ({page}) => {
	// 배송 정보가 접힌 주문 페이지에서 시작합니다.
	await page.goto("/orders/order-1");

	When("배송 정보의 제목을 클릭합니다");
	await page.getByRole("button", {name: "배송 정보"}).click();

	Then("배송 정보의 내용이 표시됩니다");
	await expect(page.getByRole("region", {name: "배송 정보"})).toBeVisible();
});
```

**Correct 1 (시작하는 상태를 `Given`으로 적습니다):**

```ts
import {Given, Then, When} from "@test/_fixture/scenario";
import {expect, test} from "@test/_fixture/test";

test("배송 정보의 제목을 클릭하면 내용이 표시됩니다", async ({page}) => {
	Given("배송 정보가 접힌 주문 페이지가 열려 있습니다");
	await page.goto("/orders/order-1");

	When("배송 정보의 제목을 클릭합니다");
	await page.getByRole("button", {name: "배송 정보"}).click();

	Then("배송 정보의 내용이 표시됩니다");
	await expect(page.getByRole("region", {name: "배송 정보"})).toBeVisible();
});
```

> 나머지 예시와 예외는 [full rule](../rules/08-01-test-keep-only-step-functions-in-test-bodies.md)에 있습니다.
