---
layer: full
readWhen: 생성 API의 mock을 바꿀 때
---

# 생성 계약 위의 도메인 builder와 endpoint handler 조립

생성 계약이 있으면 DTO factory 위에 소유 handler를 두고, 두 곳 이상이 쓰는 정상 본문만 builder로 뗍니다.
생성 폴더는 손으로 고치지 않고, 화면이 읽는 응답을 난수 fallback에 맡기지 않습니다.

생성기의 DTO와 factory 위에 소유 endpoint handler를 둡니다.
정상 본문을 두 곳 이상이 쓰면 소유 도메인 builder를 둡니다.
브라우저와 Node 연결, 사례별 덮어쓰기는 6.5가 정합니다.

## 작성 순서

생성기를 사용하는 프로젝트에서는 다음 순서로 실제 산출물의 계약을 조립합니다.
생성하지 않는 프로젝트에서 응답을 덮는 방법은 6.1이 정합니다.

1. OpenAPI와 생성 설정에서 DTO, status별 factory, handler signature를 확인합니다.
2. 소유 도메인 builder에서 DTO faker를 호출하고 관찰되는 값과 관계를 고정합니다.
   정상 본문이 handler와 spec 두 곳 이상에서 필요할 때만 builder로 떼어 내고 한 곳이면 handler 안에서 고정합니다.
3. 소유 endpoint handler에서 요청을 읽고 상태에 맞는 status 응답 factory를 선택합니다.
4. 공유 handler 목록에서 소유 handler를 생성 fallback 앞에 둡니다.

재생성 뒤에는 생성물 diff, 도메인 builder의 타입, handler의 응답, 실제 소비 테스트를 확인합니다.

## 소유 경계

| 위치 | 맡는 일 |
| --- | --- |
| 생성 폴더 | 재생성으로 갱신합니다. 손으로 보정하지 않습니다 |
| 도메인 builder | 값과 관계를 계산합니다. 표, 정렬, 수치 계산도 맡습니다. `Response`, handler, HTTP 상태를 가져오지 않습니다 |
| endpoint handler | 요청과 상태를 맡습니다 |

입력 파싱을 handler가 먼저 하거나 URL을 도메인 builder에 넘기는 방식은 프로젝트 계약에 맞춥니다.

## 응답 본문

실제 화면이 본문을 읽는 endpoint는 소유 handler에서 관찰되는 값을 정합니다.
생성 fallback이 응답한 요청은 6.2의 미처리 검출에 걸리지 않습니다.
그래서 테스트가 읽는 응답은 소유 handler로 고정하고 난수 응답을 정상 시나리오에 그대로 사용하지 않습니다.
재사용할 정상 본문은 도메인 builder에 두고 빈 목록, 401, 500 등 사례의 차이는 spec에서 덮습니다.
spec에서 같은 정상 본문이나 endpoint URL을 반복 작성하지 않습니다.

화면이 본문을 읽지 않는 응답은 소유 handler를 만들지 않고 생성 handler와 성공 status factory를 그대로 둡니다.
그런 응답은 실패 사례만 spec에서 덮습니다.

## status factory

정상 응답 본문에는 성공 status factory를 쓰고 오류 사례에는 그 오류 status factory를 씁니다.
여러 상태의 union을 만드는 범용 `Response` factory가 기본값을 합쳐 준다고 가정하지 않습니다.
factory 이름과 합치기 방식은 설치 버전과 산출물에서 확인합니다.
예제 이름을 그대로 추측하지 않습니다.

## 스펙에 없는 API

스펙에 없는 API만 handler를 직접 만듭니다.
직접 만든 handler의 상자에는 스펙에 없는 이유를 `@exception`으로 적어 생성된 endpoint의 handler와 구분합니다.
근거는 comment 3.3을 따릅니다.

참고: [Kubb 문서: MSW 플러그인 옵션](https://docs.kubb.dev/extensions/kubb-labs/plugin-msw/options),
[Kubb 문서: Faker 플러그인 옵션](https://docs.kubb.dev/extensions/kubb-labs/plugin-faker/options),
[MSW 문서: 정상 응답 handler와 오류 덮어쓰기](https://mswjs.io/guides/best-practices/structuring-handlers).

**Incorrect 1 (spec에서 생성 계약과 무관한 정상 본문을 직접 작성합니다):**

```ts
// test/orders/orders.integration.spec.ts
import { http, HttpResponse } from "msw";

import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

test("기본 주문 목록의 수량을 표시합니다", async ({ mockApi, page }) => {
	Given("서버가 수량이 1234인 주문 하나를 응답합니다");
	mockApi.use(http.get("*/api/orders", () => {
		return HttpResponse.json({ items: [{ id: "order-1", quantity: 1234 }], total: 1 });
	}));

	When("주문 화면에 진입합니다");
	await page.goto("/orders");

	Then("수량이 1,234.00으로 표시됩니다");
	await expect(page.getByRole("cell", { name: "1,234.00", exact: true })).toBeVisible();
});
```

**Correct 1 (생성 DTO, 성공 응답, handler를 소유 경계별 파일에서 조립합니다):**

```ts
// src/service/mock/make-orders.ts
import { createOrderDto } from "@/service/__kubb/mock/order-dto";

export const makeOrders = () => {
	const items = [createOrderDto({ id: "order-1", quantity: 1234, status: "open" })];

	return { items, total: items.length, page: 1, updatedAt: "2026-03-01T03:00:00Z" };
};
```
```ts
// src/service/msw/orders/get-orders.ts
import { createGetOrdersStatus200 } from "@/service/__kubb/mock/orders/get-orders";
import { getOrdersHandler, getOrdersHandlerResponse200 } from "@/service/__kubb/msw/orders/get-orders-handler";
import { makeOrders } from "@/service/mock/make-orders";

export const getOrdersMockHandler = getOrdersHandler(() => getOrdersHandlerResponse200(createGetOrdersStatus200(makeOrders())));
```
```ts
// src/service/msw/handlers.ts
import type { RequestHandler } from "msw";

import { handlers } from "@/service/__kubb/msw/handlers";
import { getOrdersMockHandler } from "@/service/msw/orders/get-orders";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 공유 핸들러의 목록
//
// @caution  모든 테스트에서 공유되므로, once 또는 가변 상태를 사용하는 핸들러는 추가하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const mockHandlers = [getOrdersMockHandler, ...handlers] satisfies RequestHandler[];
```

**Correct (오류 상태만 생성된 status factory로 덮고 실제 화면을 확인합니다):**

```ts
// test/orders/orders.integration.spec.ts
import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

import { createGetOrdersStatus500 } from "@/service/__kubb/mock/orders/get-orders";
import { getOrdersHandler, getOrdersHandlerResponse500 } from "@/service/__kubb/msw/orders/get-orders-handler";

test("주문 조회가 실패하면 오류 안내가 표시됩니다", async ({ mockApi, page }) => {
	Given("서버가 주문 조회에만 500으로 응답합니다");
	mockApi.use(getOrdersHandler(() => getOrdersHandlerResponse500(createGetOrdersStatus500({ message: "목록을 불러오지 못했습니다" }))));

	When("주문 화면에 진입합니다");
	await page.goto("/orders");

	Then("오류 안내가 표시됩니다");
	await expect(page.getByRole("alert")).toHaveText("목록을 불러오지 못했습니다");
});
```
