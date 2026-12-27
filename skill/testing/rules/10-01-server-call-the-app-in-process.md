---
title: Call the App in Process
titleKo: HTTP 엔드포인트 테스트의 프로세스 안 앱 조립과 호출
impact: HIGH
impactDescription: 포트와 서버 프로세스 없이 라우팅, 미들웨어, 검증, 처리를 한 번에 지나가는 테스트를 unit에 가까운 속도로 씁니다
appliesWhen:
  - HTTP 엔드포인트 테스트에서 앱을 올리거나 요청을 보내는 방법을 정하거나 바꿀 때
tags: testing, server, http
---

## Call the App in Process

**Impact: HIGH (포트와 서버 프로세스 없이 라우팅, 미들웨어, 검증, 처리를 한 번에 지나가는 테스트를 unit에 가까운 속도로 씁니다)**

엔드포인트의 테스트는 앱을 테스트 안에서 조립합니다.
요청은 프레임워크가 주는 프로세스 안 호출로 보냅니다.
포트를 여는 테스트는 포트, 프로세스, 전송 자체가 대상일 때만 씁니다.
그 테스트의 층은 `scope-choose-the-smallest-reliable-boundary`가 정합니다.

앱을 만드는 함수가 DB 같은 의존을 인자로 받으면 테스트마다 새 앱을 조립할 수 있습니다.
handler 함수를 직접 부르는 테스트는 엔드포인트의 테스트로 보지 않습니다.
라우팅과 미들웨어가 빠지기 때문입니다.

이 장의 예시는 Hono와 Vitest로 씁니다.
다른 프레임워크에서는 `app.request` 대신 그 프레임워크가 주는 프로세스 안 호출을 씁니다.

참고: [Hono 문서: Testing](https://hono.dev/docs/guides/testing),
[NestJS 문서: End-to-end testing](https://docs.nestjs.com/fundamentals/testing#end-to-end-testing).

**Incorrect 1 (포트를 열고 네트워크로 요청합니다. 포트가 겹치면 실패하고 서버를 닫는 일도 테스트가 맡습니다):**

<<< ../examples/server-call-the-app-in-process/01-incorrect.test.ts

**Correct 1 (테스트마다 앱을 조립하고 `app.request`로 부릅니다):**

<<< ../examples/server-call-the-app-in-process/02-correct.test.ts
