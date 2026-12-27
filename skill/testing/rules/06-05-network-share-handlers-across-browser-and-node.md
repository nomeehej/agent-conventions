---
title: Share Handlers across Browser and Node
titleKo: 브라우저와 Node의 공유 handler 목록 연결
impact: HIGH
impactDescription: 실행 환경에 따라 정상 데이터와 handler 우선순위가 달라지는 문제를 막습니다
appliesWhen:
  - MSW worker나 page.route의 getResponse 연결, 덮어쓰기 fixture의 handler 공유와 우선순위를 만들거나 바꿀 때
  - Playwright project의 `baseURL`이나 service worker 차단을 바꿀 때
requiresSelected: network-detect-unhandled-api-requests, data-isolate-and-restore-test-state
tags: testing, network, msw, playwright
---

## Share Handlers across Browser and Node

**Impact: HIGH (실행 환경에 따라 정상 데이터와 handler 우선순위가 달라지는 문제를 막습니다)**

브라우저 mock과 Node 테스트는 같은 공유 handler 목록을 가져옵니다.
응답 본문을 환경마다 복사하지 않고 어느 실행 경로가 요청을 처리하는지 하나로 정합니다.

### 환경별 연결

| 소비 환경 | 연결 방식 |
| --- | --- |
| 개발, mock 앱 E2E | mock 모드에서 `setupWorker`에 공유 handler 목록을 연결합니다 |
| Node에서 실행하는 Vitest 테스트(함수, 흉내 낸 DOM의 부품과 화면) | `setupServer`에 같은 공유 handler 목록을 연결합니다 |
| 실제 브라우저에서 실행하는 Vitest 부품 테스트 | 테스트의 `setupWorker`에 같은 공유 handler 목록을 연결합니다 |
| 브라우저 integration | service worker를 차단하고 `page.route` 콜백에서 `getResponse`로 공유 handler 목록을 해석합니다 |

worker가 켜진 앱 E2E에서는 공유 handler의 응답을 그대로 씁니다.
`page.route`가 worker가 처리한 요청을 가로채지 못하기 때문입니다.
응답을 덮는 사례는 service worker를 차단한 integration에 둡니다.

### service worker 차단

integration project는 service worker를 막은 채 앱을 엽니다.
mock 모드의 앱이 시작할 때 MSW worker를 켜는 프로젝트는 아래 둘 중 하나로 맞춥니다.

- worker 등록이 막혀도 앱이 뜨게 합니다.
- 테스트용 빌드에서 worker를 켜지 않습니다.

### `page.route` 콜백

`page.route` 콜백은 메서드, URL, 헤더, 요청 본문과 응답 상태, 헤더, 본문을 보존합니다.
cookie를 생략하는 `headers` 대신 `allHeaders`를 사용하고 상대 handler의 `baseUrl`도 맞춥니다.
여러 `Set-Cookie`는 `getSetCookie`로 읽고 줄바꿈으로 이어 전달합니다.
`route.fulfill`이 줄바꿈으로 나누는 동작은 설치 버전에서 확인합니다.
문서에 없기 때문입니다.
처리되지 않은 API 요청은 실패로 연결하고 실제 호출 허용 목록만 통과시킵니다.
`passthrough`를 무조건 네트워크로 보내지 않고 프로젝트의 실제 호출 계약을 확인합니다.

### handler의 우선순위와 수명

덮어쓰기 handler는 공유 handler보다 먼저 해석하고 요청 시작 전에 등록합니다.
테스트별 handler 목록과 가로채기는 테스트마다 만들고 종료 시 해제합니다.
공유 handler 목록은 상태 없는 반복 응답으로 한정합니다.
배열 복사는 handler 인스턴스의 상태를 초기화하지 않기 때문입니다.
`once`, generator, 변경 가능한 저장소가 필요하면 테스트마다 factory에서 새 인스턴스를 만듭니다.

참고: [MSW 문서: getResponse로 handler 목록 해석](https://mswjs.io/api/get-response),
[MSW 문서: Vitest 브라우저 모드의 setupWorker](https://mswjs.io/docs/recipes/vitest-browser-mode),
[Playwright 문서: service worker 차단](https://playwright.dev/docs/network#missing-network-events-and-service-workers),
[Playwright 문서: set-cookie 헤더 읽기](https://playwright.dev/docs/api/class-response#response-header-value).

**Incorrect 1 (Node의 공유 handler 목록과 별개인 목록을 브라우저에서 다시 작성합니다):**

<<< ../examples/network-share-handlers-across-browser-and-node/01-incorrect.ts

**Correct 1 (공유 handler 목록을 mock 모드의 MSW worker에 연결합니다):**

<<< ../examples/network-share-handlers-across-browser-and-node/02-correct.ts

**Correct (`page.route` 콜백이 요청과 응답을 보존하고 미처리 API를 거부합니다):**

<<< ../examples/network-share-handlers-across-browser-and-node/03-correct.ts

**Correct (fixture가 테스트별 우선순위와 가로채기 수명을 소유합니다):**

<<< ../examples/network-share-handlers-across-browser-and-node/04-correct.ts

**Correct (project 둘이 같은 앱을 열고 integration만 service worker를 차단합니다):**

<<< ../examples/network-share-handlers-across-browser-and-node/05-correct.config.ts
