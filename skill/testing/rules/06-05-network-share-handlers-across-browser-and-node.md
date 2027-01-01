---
layer: full
readWhen: mock 연결이나 service worker를 바꿀 때
---

# 브라우저와 Node의 공유 handler 목록 연결

브라우저와 Node는 공유 handler 목록 하나를 씁니다.
브라우저 integration은 service worker를 막고 `page.route`와 `getResponse`로 해석합니다.

응답 본문을 환경마다 복사하지 않고 어느 실행 경로가 요청을 처리하는지 하나로 정합니다.

## 환경별 연결

| 소비 환경 | 연결 방식 |
| --- | --- |
| 개발, mock 앱 E2E | mock 모드에서 `setupWorker`에 공유 handler 목록을 연결합니다 |
| Node에서 실행하는 Vitest 테스트(함수, 흉내 낸 DOM의 부품과 화면) | `setupServer`에 같은 공유 handler 목록을 연결합니다 |
| 실제 브라우저에서 실행하는 Vitest 부품 테스트 | 테스트의 `setupWorker`에 같은 공유 handler 목록을 연결합니다 |
| 브라우저 integration | service worker를 차단하고 `page.route` 콜백에서 `getResponse`로 공유 handler 목록을 해석합니다 |

worker가 켜진 앱 E2E에서는 공유 handler의 응답을 그대로 씁니다.
`page.route`가 worker가 처리한 요청을 가로채지 못하기 때문입니다.
응답을 덮는 사례는 service worker를 차단한 integration에 둡니다.

## service worker 차단

integration project는 `serviceWorkers: "block"`으로 service worker를 막은 채 앱을 엽니다.
mock 모드의 앱이 시작할 때 MSW worker를 켜는 프로젝트는 아래 둘 중 하나로 맞춥니다.

- worker 등록이 막혀도 앱이 뜨게 합니다.
- 테스트용 빌드에서 worker를 켜지 않습니다.

## `page.route` 콜백

`page.route` 콜백은 메서드, URL, 헤더, 요청 본문과 응답 상태, 헤더, 본문을 보존합니다.
cookie를 생략하는 `headers` 대신 `allHeaders`를 사용하고 상대 handler의 `baseUrl`도 맞춥니다.
여러 `Set-Cookie`는 `getSetCookie`로 읽고 줄바꿈으로 이어 전달합니다.
`route.fulfill`이 줄바꿈으로 나누는 동작은 설치 버전에서 확인합니다.
문서에 없기 때문입니다.
처리되지 않은 API 요청은 실패로 연결하고(6.2) 실제 호출 허용 목록만 통과시킵니다.
`passthrough`를 무조건 네트워크로 보내지 않고 프로젝트의 실제 호출 계약을 확인합니다.

## handler의 우선순위와 수명

덮어쓰기 handler는 공유 handler보다 먼저 해석하고 요청 시작 전에 등록합니다.
테스트별 handler 목록과 가로채기는 테스트마다 만들고 종료 시 해제합니다(3.3).
공유 handler 목록은 상태 없는 반복 응답으로 한정합니다.
배열 복사는 handler 인스턴스의 상태를 초기화하지 않기 때문입니다.
`once`, generator, 변경 가능한 저장소가 필요하면 테스트마다 factory에서 새 인스턴스를 만듭니다.

참고: [MSW 문서: getResponse로 handler 목록 해석](https://mswjs.io/api/get-response),
[MSW 문서: Vitest 브라우저 모드의 setupWorker](https://mswjs.io/docs/recipes/vitest-browser-mode),
[Playwright 문서: service worker 차단](https://playwright.dev/docs/network#missing-network-events-and-service-workers),
[Playwright 문서: set-cookie 헤더 읽기](https://playwright.dev/docs/api/class-response#response-header-value).

**Incorrect 1 (Node의 공유 handler 목록과 별개인 목록을 브라우저에서 다시 작성합니다):**

```ts
// src/service/msw/worker.ts
import { http, HttpResponse } from "msw";
import { setupWorker } from "msw/browser";

import { mock_unhandled_api_prefix } from "@/service/msw/_constant/mock";

const browserHandlers = [http.get("*/api/orders", () => {
	return HttpResponse.json({ items: [], total: 0 });
})];

export const startMockWorker = async () =>
	setupWorker(...browserHandlers).start({
		onUnhandledRequest: (request, print) => {
			if (new URL(request.url).pathname.startsWith("/api/")) {
				console.error(mock_unhandled_api_prefix, request.method, request.url);
				print.error();
			}
		},
	});
```

**Correct 1 (공유 handler 목록을 mock 모드의 MSW worker에 연결합니다):**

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

**Correct (`page.route` 콜백이 요청과 응답을 보존하고 미처리 API를 거부합니다):**

```ts
// test/_fixture/create-mock-route.ts
import { Buffer } from "node:buffer";
import { getResponse } from "msw";

import type { Route } from "@playwright/test";
import type { RequestHandler } from "msw";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모의 라우트 생성
//
// @desc        요청을 핸들러에 전달하고, 핸들러의 응답을 브라우저에 반환하는 함수를 생성합니다.
// @constraint  처리되지 않은 요청은 외부로 전송하지 않으며, 오류로 처리합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const createMockRoute = (handlers: RequestHandler[]) => async (route: Route) => {
	const request = route.request();
	const requestBody = request.postDataBuffer();
	const response = await getResponse(handlers, new Request(request.url(), {
		method: request.method(),
		headers: await request.allHeaders(),
		body: requestBody === null ? undefined : new Uint8Array(requestBody),
	}), { baseUrl: new URL(request.url()).origin });
	if (!response || response.headers.get("x-msw-intention") === "passthrough") {
		throw new Error(`Unhandled mock API: ${request.method()} ${request.url()}`);
	}

	const cookies = response.headers.getSetCookie();

	await route.fulfill({
		status: response.status,
		headers: {
			...Object.fromEntries(response.headers),
			...(cookies.length > 0 ? { "set-cookie": cookies.join("\n") } : {}),
		},
		body: Buffer.from(await response.arrayBuffer()),
	});
};
```

**Correct (fixture가 테스트별 우선순위와 가로채기 수명을 소유합니다):**

```ts
// test/_fixture/test.ts
import { test as base, expect } from "@playwright/test";
import { createMockRoute } from "@test/_fixture/create-mock-route";

import type { RequestHandler } from "msw";

import { mockHandlers } from "@/service/msw/handlers";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트의 fixture
//
// use  테스트에서 사용할 핸들러를 추가합니다. page.goto보다 먼저 호출해야 첫 조회에 반영됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Fixtures {
	mockApi: {
		use: (...handlers: RequestHandler[]) => void;
	};
}

export { expect };

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모의 API를 사용하는 테스트
//
// @desc     테스트마다 공유 핸들러로 모의 API를 시작하며, 테스트가 종료되면 해제합니다.
// @caution  앞에 있는 핸들러가 먼저 사용되므로, 테스트에서 추가한 핸들러는 공유 핸들러의 앞에 둡니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const test = base.extend<Fixtures>({
	mockApi: [async ({ page }, use) => {
		const handlers: RequestHandler[] = [...mockHandlers];
		const route = createMockRoute(handlers);
		await page.route("**/api/**", route);
		try {
			await use({
				use: (...overrides) => {
					handlers.unshift(...overrides);
				},
			});
		} finally {
			await page.unroute("**/api/**", route);
		}
	}, { auto: true }],
});
```
