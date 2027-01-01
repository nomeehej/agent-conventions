---
layer: full
readWhen: 허용치나 기준 이미지를 바꿀 때
---

# 시각 비교의 렌더 환경과 matcher 설정 일치

시각 비교는 기준값과 같은 렌더 환경에서 데이터와 시각을 고정하고, 안정된 필요한 영역만 비교합니다.

기준값과 같은 브라우저, OS, 폰트, 뷰포트처럼 필요한 렌더 환경에서 실행합니다.
이미지가 안정된 뒤 비교합니다.

| 실제 비교 | 적용할 설정 |
| --- | --- |
| page나 locator의 `toHaveScreenshot` | `expect.toHaveScreenshot` |
| 이미지 `Buffer`의 `toMatchSnapshot` | `expect.toMatchSnapshot` 또는 그 호출의 옵션 |

두 matcher의 허용치 설정은 서로 대신 적용되지 않습니다.
허용치는 관측한 렌더 오차와 중요한 차이를 검출할 수 있는 근거로 정합니다.
canvas의 사용자 액션이나 레이아웃 자체가 대상이면 이미지 안정화와 DOM, 위치 단언을 함께 선택합니다.
기준 이미지는 변경 결과를 직접 보고 승인합니다.
플랫폼별 기준을 둘지는 실행 환경에 맞게 정합니다.

참고: [Playwright 문서: 시각 비교와 기준 환경](https://playwright.dev/docs/test-snapshots),
[Playwright 문서: 스크린샷 비교 설정](https://playwright.dev/docs/api/class-testconfig#test-config-expect).

**Incorrect 1 (Buffer 비교도 쓰는 프로젝트에서 `toHaveScreenshot`에만 허용치를 설정합니다):**

```ts
// playwright.config.ts
import { defineConfig } from "@playwright/test";

// -----------------------------------------------------------------------------------------------------------------------------------------
// Playwright의 설정
//
// @constraint  이 프로젝트에서는 이미지 Buffer를 expect(buffer).toMatchSnapshot()으로도 비교합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export default defineConfig({
	expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01 } },
	use: { viewport: { width: 1280, height: 720 }, timezoneId: "Asia/Seoul" },
});
```

**Correct 1 (Buffer 비교도 쓰는 프로젝트에서 `toMatchSnapshot`에도 같은 허용치를 설정합니다):**

```ts
// playwright.config.ts
import { defineConfig } from "@playwright/test";

// -----------------------------------------------------------------------------------------------------------------------------------------
// Playwright의 설정
//
// @constraint  이 프로젝트에서는 이미지 Buffer를 expect(buffer).toMatchSnapshot()으로도 비교합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export default defineConfig({
	expect: {
		toHaveScreenshot: { maxDiffPixelRatio: 0.01 },
		toMatchSnapshot: { maxDiffPixelRatio: 0.01 },
	},
	use: { viewport: { width: 1280, height: 720 }, timezoneId: "Asia/Seoul" },
});
```

**Correct (데이터와 렌더 완료를 확인한 locator를 toHaveScreenshot으로 비교합니다):**

```ts
// test/orders/chart.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then } from "@test/_fixture/scenario";

test("차트 이미지가 기준값과 같습니다", async ({ page }) => {
	Given("고정 데이터로 그린 수량 차트가 렌더를 마쳤습니다");
	await page.goto("/orders/chart");
	const chart = page.getByTestId("quantity-chart");
	await expect(chart).toHaveAttribute("data-state", "ready");

	Then("차트 이미지가 기준값과 같습니다");
	await expect(chart).toHaveScreenshot("quantity-chart.png");
});
```
