---
layer: full
readWhen: smoke, sanity나 태그를 정할 때
---

# 테스트 층과 smoke, sanity 선별 목적의 구분

smoke, sanity, regression은 층이 아니라 기존 사례를 선택하는 목적이며, 태그나 목록으로 실행하고 0건은 통과가 아닙니다.

unit, integration, E2E는 사례가 시작하는 것으로 나눈 층입니다.
smoke, sanity, regression을 unit, integration, E2E와 나란한 층으로 두지 않습니다.

## 판단 기준

아래 선별 기준을 팀 기본값으로 씁니다.
프로젝트의 기존 정의가 다르면 그 계약을 명시합니다.

| 목적 | 선택하는 기준 | 통과가 보장하는 범위 |
| --- | --- | --- |
| smoke | 배포한 산출물의 진입, 핵심 자원, 대표 흐름 | 다음 검증을 진행할 최소 상태 |
| sanity | 변경점, 결함 수정과 직접 연결된 인접 흐름 | 해당 변경의 좁은 정상 여부 |
| regression | 기존 계약과 실패 이력을 위험에 따라 선택 | 실행한 기존 기능의 회귀 여부 |

smoke는 모든 화면을 순회하지 않고 배포 환경에서 실행할 수 있는 안전한 대표 사례를 선택합니다.
빠르게 끝났다는 이유만으로 smoke라고 부르지 않습니다.
sanity는 수정 사례 하나에 그치지 않고 끊어질 수 있는 연결과 인접 경계도 포함합니다.
골든과 시각 비교, negative는 필요한 층에서 함께 씁니다.
골든과 시각 비교는 비교 방식이고 negative는 시나리오 종류이기 때문입니다.

## 선별 실행

기존 사례를 태그나 명시적 목록으로 선택해 실행합니다.
기존 사례를 복사해 별도 테스트를 만들지 않습니다.
선별 결과가 0건이면 통과가 아닙니다.

## 태그

태그는 경로와 project로 선택할 수 없는 실행 묶음에만 답니다.
브라우저 사례의 까닭을 적는 태그는 예외입니다(1.7).
기능 영역은 폴더와 파일 이름이 나타내므로 태그로 다시 달지 않습니다.
태그 이름은 프로젝트 계약입니다.

태그와 우선순위는 별개입니다.
중요도가 높다고 모두 smoke로 지정하지 않습니다.
우선순위 태그로 배포 전 최소 묶음을 선택하는 프로젝트도 그 묶음은 대표 사례로 좁힙니다.

참고: [Playwright 문서: 테스트 태그](https://playwright.dev/docs/test-annotations#tag-tests),
[ISTQB 용어집(imbus 게시): smoke test 정의](https://www.imbus.de/en/glossar/term/smoke-test),
[Ham Vocke: 테스트 용어의 혼란](https://martinfowler.com/articles/practical-test-pyramid.html).

**Incorrect 1 (순수 포맷 검사를 배포 smoke의 근거로 삼습니다):**

```ts
// src/util/number/format-quantity.test.ts
import { expect, test } from "vitest";

import { formatQuantity } from "@/util/number/format-quantity";

test("배포 smoke: 수량을 표시합니다", () => {
	const label = formatQuantity(1234);

	expect(label).toBe("1,234.00");
});
```

**Correct 1 (실제 앱의 대표 진입 사례를 smoke로 선택합니다):**

```ts
// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Then, When } from "@test/_fixture/scenario";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 화면 smoke 테스트의 상수
//
// deployed_order_id  배포 환경에 미리 준비된 읽기 전용 주문의 ID입니다.
//
// @constraint  세션도 배포 환경에 미리 준비되어 있어야 합니다.
// @constraint  baseURL은 검증할 배포 산출물의 주소입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const deployed_order_id = "order-1";

test("주문 화면에 진입하면 대표 목록을 조회합니다", { tag: "@smoke" }, async ({ page }) => {
	When("주문 화면에 진입합니다");
	await page.goto("/orders");

	Then("화면 제목과 주문 order-1이 표시됩니다");
	await expect(page.getByRole("heading", { name: "주문", exact: true })).toBeVisible();
	await expect(page.getByRole("table", { name: "주문 목록" }).getByRole("cell", { name: deployed_order_id, exact: true })).toBeVisible();
});
```

**Correct (같은 사례를 태그로 선별하고 수집 결과를 먼저 확인합니다):**

```text
# test/README.md: 프로젝트가 정한 선택 규약
# smoke: 배포 산출물의 읽기 전용 대표 진입입니다. 태그가 있는 기존 사례만 실행합니다.
npx playwright test --project=e2e --grep @smoke --list
npx playwright test --project=e2e --grep @smoke

# sanity: 이번 수정의 사례 ID와 인접 흐름을 선택합니다. 별도 테스트 파일을 복사하지 않습니다.
npx playwright test --project=integration --grep 'ORD-014|ORD-015' --list
npx playwright test --project=integration --grep 'ORD-014|ORD-015'

# 수집 0건은 통과가 아닙니다. grep, project, 실제 실행 환경을 결과에 함께 기록합니다.
```
