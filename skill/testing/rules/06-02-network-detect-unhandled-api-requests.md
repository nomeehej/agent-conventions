---
layer: full
readWhen: 미처리 요청의 정책을 정할 때
checkedBy: `check.ts --rule 6.2`(`bypass`, `warn`, 설정 없는 `listen`)
---

# mock에서 빠진 API 요청 검출

처리되지 않은 API 요청은 테스트를 실패시키며, 로그만 남기거나 전부 우회하지 않습니다.

정적 자원이나 명시적으로 실제 호출할 경로는 허용 목록으로 구분합니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"handler가<br>매칭되는가?"} -- 예 --> r1("mock 응답")
	q1 -- 아니요 --> q2{"정적 자원이나 실제 호출<br>허용 목록인가?"} -- 예 --> r2("실제 네트워크로 통과")
	q2 -- 아니요 --> r3("실패로 연결")
```

handler의 매칭 조건과 우선순위, 덮어쓰기 handler의 초기화를 확인합니다.
`page.route`의 `fallback`은 앞서 등록된 handler로 넘기는 용도와 실제 네트워크로 빠지는 경우를 구분합니다.

## 테스트 실패로 연결

오류 로그만으로 테스트 실패가 보장된다고 가정하지 않고 실행 결과에 연결되는지 확인합니다.
MSW worker는 미처리 API를 구별할 표식을 기록합니다.
mock 앱 E2E의 실행 fixture가 종료 때 그 기록으로 누락을 단언합니다.
화면이 fetch 실패를 처리하거나 다른 화면으로 이동해도 기록이 사라지지 않게 Node 쪽에 보관합니다.

## 유의 사항

이 규칙의 MSW 설정은 2.x 기준입니다.
3.x는 `onUnhandledFrame`과 `{ frame, defaults }` 콜백을 씁니다.

참고: [MSW 문서: listen()의 onUnhandledFrame 옵션(3.x)](https://mswjs.io/api/setup-server/listen),
[MSW 문서: 미처리 요청 오류 처리](https://mswjs.io/guides/best-practices/avoid-request-assertions#unhandled-requests).

**Incorrect 1 (처리되지 않은 API 요청을 모두 우회합니다):**

```ts
// src/service/msw/handlers.test.ts
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { setupServer } from "msw/node";

import { mockHandlers } from "@/service/msw/handlers";

const server = setupServer(...mockHandlers);

beforeAll(() => {
	server.listen({ onUnhandledRequest: "bypass" });
});
afterEach(() => {
	server.resetHandlers();
});
afterAll(() => {
	server.close();
});

test("공유 handler 목록이 주문 목록 응답을 돌려줍니다", async () => {
	const response = await fetch("https://app.example.test/api/orders");

	expect(await response.json()).toMatchObject({ total: 1, items: [{ id: "order-1" }] });
});
```

**Correct 1 (미처리 요청을 오류로 드러냅니다):**

```ts
// src/service/msw/handlers.test.ts
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { setupServer } from "msw/node";

import { mockHandlers } from "@/service/msw/handlers";

const server = setupServer(...mockHandlers);

beforeAll(() => {
	server.listen({ onUnhandledRequest: "error" });
});
afterEach(() => {
	server.resetHandlers();
});
afterAll(() => {
	server.close();
});

test("공유 handler 목록이 주문 목록 응답을 돌려줍니다", async () => {
	const response = await fetch("https://app.example.test/api/orders");

	expect(await response.json()).toMatchObject({ total: 1, items: [{ id: "order-1" }] });
});
```

**Correct (MSW worker가 남긴 미처리 API 표식을 mock 앱 E2E fixture가 종료 때 단언합니다):**

```ts
// src/service/msw/_constant/mock.ts

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모의 API의 상수
//
// mock_unhandled_api_prefix  처리되지 않은 요청의 콘솔 메시지에 붙는 접두사입니다. worker와 테스트의 fixture에서 함께 사용됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const mock_unhandled_api_prefix = "[mock-api-unhandled]";
```
```ts
// src/service/msw/worker.ts
import { setupWorker } from "msw/browser";

import { mock_unhandled_api_prefix } from "@/service/msw/_constant/mock";
import { mockHandlers } from "@/service/msw/handlers";

export const startMockWorker = async () =>
	setupWorker(...mockHandlers).start({
		onUnhandledRequest: (request, print) => {
			if (new URL(request.url).pathname.startsWith("/api/")) {
				console.error(mock_unhandled_api_prefix, request.method, request.url);
				print.error();
			}
		},
	});
```
```ts
// test/_fixture/e2e-test.ts
import { test as base, expect } from "@playwright/test";

import type { ConsoleMessage } from "@playwright/test";

import { mock_unhandled_api_prefix } from "@/service/msw/_constant/mock";

interface Fixtures {
	mockApiFailures: undefined;
}

export { expect };

// -----------------------------------------------------------------------------------------------------------------------------------------
// 처리되지 않은 요청을 확인하는 테스트
//
// @desc     처리되지 않은 모의 API 요청이 있는 경우, 테스트가 종료되는 시점에 실패로 처리합니다.
// @caution  브라우저에 저장된 기록은 문서가 교체되면 삭제되므로, 요청의 기록은 Node에 저장합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const test = base.extend<Fixtures>({
	mockApiFailures: [async ({ page }, use) => {
		const unhandled: string[] = [];

		const collectMockError = (message: ConsoleMessage) => {
			if (message.type() === "error" && message.text().startsWith(mock_unhandled_api_prefix)) unhandled.push(message.text());
		};
		page.on("console", collectMockError);
		try {
			await use(undefined);
			expect(unhandled, "미처리 mock API 요청").toStrictEqual([]);
		} finally {
			page.off("console", collectMockError);
		}
	}, { auto: true }],
});
```
