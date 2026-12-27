---
title: Override Transport and Keep Owned Logic Real
titleKo: 화면과 부품 테스트의 네트워크 응답 교체와 실제 처리 유지
impact: HIGH
impactDescription: 요청 조립과 응답 변환, provider, 화면 상태의 실제 연결을 확인합니다
appliesWhen:
  - 화면이나 부품 테스트의 API mock, 응답 덮어쓰기, 요청 본문 단언을 추가하거나 바꿀 때
  - 화면 테스트가 쓰는 공유 handler의 응답을 바꿀 때
tags: testing, network
---

## Override Transport and Keep Owned Logic Real

**Impact: HIGH (요청 조립과 응답 변환, provider, 화면 상태의 실제 연결을 확인합니다)**

화면이나 부품의 상태를 검증할 때는 네트워크 경계에서 필요한 응답만 교체합니다.
화면의 hook, 응답 매퍼, provider를 대체하거나 DOM을 직접 써서 기대 화면을 만들지 않습니다.

### 요청 확인

```mermaid
flowchart LR
	q1{"요청이 화면에<br>흔적을 남기는가?"} -- 예 --> r1("handler가 요청을 검증하고<br>화면 결과를 단언")
	q1 -- 아니요 --> r2("요청을 직접 단언")
```

요청 필드는 handler가 검증하고 잘못되면 오류 응답을 돌려줍니다.
요청을 맞게 보냈는지는 화면 결과로 확인합니다.
화면에 흔적이 남지 않는 요청만 직접 단언합니다.

### 응답 교체

공유 handler의 기본 응답과 덮어쓰기 handler를 구분합니다.
덮어쓰기 handler는 요청이 시작되기 전에 등록합니다.

| 프로젝트에 있는 것 | 응답을 덮는 방법 |
| --- | --- |
| 생성기와 공유 handler 목록 | `network-compose-generated-contracts-through-owned-builders`의 handler를 `mockApi.use`로 덮습니다 |
| 공유 handler 목록만 | 직접 만든 handler를 `mockApi.use`로 덮습니다. 본문은 타입이 있는 기존 테스트 데이터로 만듭니다 |
| 공유 handler 목록이 없음 | spec에서 `page.route`로 덮습니다. 본문은 생성기가 있으면 생성기로 만들고 없으면 직접 적습니다 |

`page.route`는 `serviceWorkers: "block"`인 project에서만 씁니다.
worker가 켜진 앱 E2E에서는 `page.route`가 worker가 처리하는 요청을 가로채지 못하기 때문입니다.

참고: [MSW 문서: 요청 단언 피하기](https://mswjs.io/guides/best-practices/avoid-request-assertions),
[Playwright 문서: service worker 차단](https://playwright.dev/docs/network#missing-network-events-and-service-workers),
[Kent C. Dodds: fetch를 mock하지 말고 네트워크 경계에서 처리](https://kentcdodds.com/blog/stop-mocking-fetch).

**Incorrect 1 (응답 처리 대신 DOM에 기대 문구를 직접 씁니다):**

<<< ../examples/network-override-transport-and-keep-owned-logic-real/01-incorrect.test.ts

**Correct 1 (API 응답을 바꾸고 실제 화면의 표시를 확인합니다):**

<<< ../examples/network-override-transport-and-keep-owned-logic-real/02-correct.test.ts

**Correct (공유 handler 목록이 없는 프로젝트는 worker를 차단하고 응답 본문을 직접 덮습니다):**

<<< ../examples/network-override-transport-and-keep-owned-logic-real/03-correct.test.ts
