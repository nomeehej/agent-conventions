# Keep One Subject per Spec File and Group by Setup

**Impact: MEDIUM (파일 이름으로 사례의 위치를 찾고 변경과 무관한 사례를 다시 실행하지 않습니다)**

spec 파일 하나에는 화면의 주제 하나를 담고 사례는 파일 맨 위에 둡니다.
Playwright가 실행할 사례를 파일 단위로 선택하고 리포트의 제목 앞에 파일 경로를 붙이기 때문입니다.

### 파일의 단위

폴더는 화면이고 파일은 그 화면의 주제입니다.
주제는 화면의 기능 하나이거나 사용자의 흐름 하나입니다.
파일 이름은 `<화면>-<주제>.<층>.spec.ts`이고 그 파일의 모든 사례를 나타냅니다.
주제가 하나인 화면은 `<화면>.<층>.spec.ts`로 둡니다.
새 사례는 이름이 맞는 파일에 먼저 둡니다.

| 사례의 관계 | 파일 |
| --- | --- |
| 서로 다른 기능을 다루고 한쪽의 실패가 다른 쪽과 무관합니다 | 기능마다 나눕니다 |
| 같은 기능이고 빈 상태, 오류, 권한 같은 조건만 다릅니다 | 그 기능의 파일에 둡니다 |
| 사례가 하나이고 같은 기능의 파일이 있습니다 | 그 파일에 둡니다 |

줄 수와 사례 수로 파일을 나누지 않습니다.

### describe

`test.describe`는 한 파일 안에서 준비가 다른 사례를 묶을 때만 씁니다.
준비만 다르고 주제가 같은 사례는 파일을 나누지 않고 describe로 묶습니다.
준비는 응답, 역할, 창 크기, 테마, 시각처럼 사례가 시작하는 조건입니다.
그 준비는 describe 안의 `test.use`나 `beforeEach`에 둡니다.
describe의 제목에는 그 조건을 적습니다.
describe 안에 describe를 넣지 않습니다.

파일의 모든 사례를 감싸는 describe는 두지 않습니다.
파일 이름이 이미 주제를 나타내기 때문입니다.
`test.use`와 훅은 파일 맨 위에 두어도 파일의 모든 사례에 적용됩니다.

### 관련 규칙

- `scope-place-tests-by-owner-and-separate-runner-globs`: `test/`의 폴더와 러너의 수집 패턴
- `scope-separate-test-level-from-suite-purpose`: 태그로 선택하는 실행 묶음

참고: [Playwright 문서: 파일 단위의 병렬 실행](https://playwright.dev/docs/test-parallel),
[Playwright 문서: 테스트 묶음](https://playwright.dev/docs/test-annotations#group-tests),
[Cypress 문서: spec 파일 하나에 담는
범위](https://docs.cypress.io/app/core-concepts/writing-and-organizing-tests#How-much-to-put-in-one-spec-file).

**Incorrect 1 (한 화면의 두 기능을 한 파일에 담고 describe로 나눕니다):**

```ts
// test/orders/orders.integration.spec.ts
import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

test.describe("주문 필터", () => {
	test("상태를 선택하면 주소에 그 상태가 남습니다", async ({ page }) => {
		Given("주문 목록을 열었습니다");
		await page.goto("/orders");

		When("상태 필터에서 결제 완료를 선택합니다");
		await page
			.getByRole("combobox", { name: "상태", exact: true })
			.selectOption({ label: "결제 완료" });

		Then("주소에 결제 완료 상태가 남습니다");
		await expect(page).toHaveURL("/orders?status=paid");
	});
});

test.describe("주문 등록", () => {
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
});
```

**Correct 1 (기능마다 파일을 나누고 사례를 파일 맨 위에 둡니다):**

```ts
// test/orders/orders-filter.integration.spec.ts
import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

test("상태를 선택하면 주소에 그 상태가 남습니다", async ({ page }) => {
	Given("주문 목록을 열었습니다");
	await page.goto("/orders");

	When("상태 필터에서 결제 완료를 선택합니다");
	await page
		.getByRole("combobox", { name: "상태", exact: true })
		.selectOption({ label: "결제 완료" });

	Then("주소에 결제 완료 상태가 남습니다");
	await expect(page).toHaveURL("/orders?status=paid");
});
```

> 나머지 예시와 예외는 [full rule](../rules/05-05-playwright-keep-one-subject-per-spec-file-and-group-by-setup.md)에 있습니다.
