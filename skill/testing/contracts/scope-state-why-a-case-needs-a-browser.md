# State Why a Case Needs a Browser

**Impact: MEDIUM (브라우저가 필요 없는 사례가 느린 환경에 쌓이지 않고, 남은 브라우저 사례의 까닭을 셀 수 있습니다)**

같은 층을 브라우저 없는 환경에서도 테스트하면 브라우저 사례마다 실제 브라우저가 필요한 까닭을 태그로 남깁니다.
까닭이 없는 사례는 브라우저 없는 환경에 둡니다.
브라우저 사례는 앱이나 부품을 실제로 그리므로 같은 계약을 더 느리게 확인하기 때문입니다.

부품을 실제 브라우저에서만 테스트하는 프로젝트처럼 그 경계의 러너가 브라우저 하나뿐이면 까닭을 남기지 않습니다.
옮길 환경이 없기 때문입니다.

### 판단 기준

| 까닭 | 확인하는 결과 |
| --- | --- |
| 모양 | 계산된 스타일, 크기와 위치, 넘침과 줄바꿈, CSS가 숨긴 요소 |
| 포인터 | hover, 끌기, 가려져서 눌리지 않는 요소 |
| 포커스 | Tab 순서, `:focus-visible` |
| 브라우저 기능 | 네이티브 컨트롤, 스크롤 위치, canvas, 전환 효과의 끝, `IntersectionObserver`, 파일 선택과 다운로드 |
| 이동 | 주소로 진입, 새로 고침, 히스토리, 리다이렉트 |
| 연결 | 빌드한 앱에서 화면이 열리는 대표 사례, 서버가 보낸 변경의 도착 |

사례가 표의 결과를 하나라도 확인하면 그 까닭을 답니다.
이동이나 연결을 확인하는 사례는 도착한 화면의 글만 단언해도 까닭이 있습니다.
그 밖에 글, 클릭, 폼의 값만 단언하는 사례에는 까닭이 없습니다.

### 태그 표기

태그는 러너의 태그 옵션에 적습니다.
Playwright는 `tag`, Vitest는 `tags`입니다.
Vitest는 설정에 정의한 태그만 받습니다.
까닭의 목록, 태그 이름, 태그가 빠진 사례를 막는 검사는 프로젝트 계약이 정합니다.
계약에 적을 항목은 `scope-record-boundaries-in-the-project-contract`가 정합니다.

참고: [Playwright 문서: 테스트 태그](https://playwright.dev/docs/test-annotations#tag-tests),
[Vitest 문서: 테스트 태그](https://vitest.dev/guide/test-tags),
[Vitest 문서: 흉내 낸 환경의 한계](https://vitest.dev/guide/browser/why#the-simulation-caveat).

**Incorrect 1 (표의 가로 넘침을 보는 브라우저 사례에 까닭이 없습니다):**

```ts
// test/orders/orders-table.integration.spec.ts
import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

test("좁은 창에서도 주문 표가 가로로 넘치지 않습니다", async ({ page }) => {
	Given("창의 폭이 1024px입니다");
	await page.setViewportSize({ width: 1024, height: 768 });

	When("주문 화면에 진입합니다");
	await page.goto("/orders");

	Then("표의 내용이 보이는 폭을 넘지 않습니다");
	const table = page.getByRole("table", { name: "주문 목록" });
	await expect.poll(() => table.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
});
```

**Correct 1 (프로젝트 계약이 정한 태그로 레이아웃을 읽는 사례임을 남깁니다):**

```ts
// test/orders/orders-table.integration.spec.ts
import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

test("좁은 창에서도 주문 표가 가로로 넘치지 않습니다", { tag: "@layout" }, async ({ page }) => {
	Given("창의 폭이 1024px입니다");
	await page.setViewportSize({ width: 1024, height: 768 });

	When("주문 화면에 진입합니다");
	await page.goto("/orders");

	Then("표의 내용이 보이는 폭을 넘지 않습니다");
	const table = page.getByRole("table", { name: "주문 목록" });
	await expect.poll(() => table.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
});
```

> 나머지 예시와 예외는 [full rule](../rules/01-07-scope-state-why-a-case-needs-a-browser.md)에 있습니다.
