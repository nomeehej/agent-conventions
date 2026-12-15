---
title: Guard Response Contracts with Schemas
titleKo: 응답 계약은 스키마와 생성한 명세로 지킵니다
impact: HIGH
impactDescription: 응답의 모양이 바뀌면 테스트와 클라이언트의 생성 코드가 같은 자리에서 알아챕니다
appliesWhen:
  - HTTP 엔드포인트 테스트에서 응답 본문을 읽거나 비교할 때
  - API 명세의 생성이나 커밋 확인을 추가하거나 바꿀 때
tags: testing, server, http
---

## Guard Response Contracts with Schemas

**Impact: HIGH (응답의 모양이 바뀌면 테스트와 클라이언트의 생성 코드가 같은 자리에서 알아챕니다)**

테스트는 응답 본문을 라우트가 선언한 스키마로 읽습니다.
API 명세는 그 스키마에서 생성해 저장소에 커밋합니다.
다시 생성한 결과가 커밋한 것과 다르면 실패하는 확인을 둡니다.

| 본문을 읽는 방법 | 놓치는 변경 |
| --- | --- |
| 타입 단언 | 빠진 필드 |
| 본문의 일부만 비교 | 더해진 필드 |
| 모르는 필드를 지우는 스키마로 읽은 값만 비교 | 더해진 필드 |

응답 계약을 보는 단언은 본문을 스키마로 읽은 다음 읽기 전의 본문 전체를 비교합니다.
남은 상태를 보려고 다시 읽은 본문은 스키마로 읽은 값에서 볼 필드만 비교합니다.

클라이언트가 이 명세에서 타입과 mock을
생성하면(`network-compose-generated-contracts-through-owned-builders`) 서버와 화면이 같은 계약을 봅니다.

참고: [Svix: 커밋한 OpenAPI 명세와 생성 결과의
비교](https://www.svix.com/blog/robust-apis-through-openapi-generation/).

**Incorrect 1 (본문을 타입 단언으로 읽고 일부만 봅니다):**

<<< ../examples/server-guard-response-contracts-with-schemas/01-incorrect.test.ts

**Correct 1 (스키마로 읽고 본문 전체를 비교합니다):**

<<< ../examples/server-guard-response-contracts-with-schemas/02-correct.test.ts
