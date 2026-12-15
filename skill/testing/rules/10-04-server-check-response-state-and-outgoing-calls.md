---
title: Check the Response, the State and the Outgoing Calls
titleKo: 결과는 응답, 남은 상태, 밖으로 나간 호출로 확인합니다
impact: HIGH
impactDescription: 상태 코드만 맞고 저장이나 알림이 빠진 처리를 테스트가 잡습니다
appliesWhen:
  - HTTP 엔드포인트 테스트의 단언을 추가하거나 바꿀 때
  - 서버 테스트의 준비 요청을 추가하거나 바꿀 때
tags: testing, server, http
---

## Check the Response, the State and the Outgoing Calls

**Impact: HIGH (상태 코드만 맞고 저장이나 알림이 빠진 처리를 테스트가 잡습니다)**

엔드포인트의 테스트는 응답의 상태 코드와 본문, 요청 뒤에 남은 상태, 밖으로 나간 호출을 확인합니다.
남은 상태는 다시 읽는 API가 있으면 API로 읽습니다.
다시 읽는 API가 없을 때만 DB를 직접 읽습니다.

거절하는 사례는 거절한 응답과 함께 상태가 바뀌지 않았음을 봅니다.
준비 단계에서 보낸 요청도 상태 코드를 단언합니다.
그러면 준비가 실패한 테스트가 다른 이유로 통과하지 않습니다.

참고: [Yoni Goldberg: 백엔드 흐름의 결과
다섯](https://github.com/goldbergyoni/nodejs-testing-best-practices),
[Zulip: 응답과 요청 뒤 서버의 상태
확인](https://raw.githubusercontent.com/zulip/zulip/main/docs/testing/philosophy.md),
[Strapi: 준비 요청의 상태 코드
단언](https://raw.githubusercontent.com/strapi/strapi/develop/tests-next/api/README.md).

**Incorrect 1 (상태 코드만 봅니다):**

<<< ../examples/server-check-response-state-and-outgoing-calls/01-incorrect.test.ts

**Correct 1 (응답, API로 다시 읽은 주문, 가짜 메일 서버가 받은 메일을 봅니다):**

<<< ../examples/server-check-response-state-and-outgoing-calls/02-correct.test.ts
