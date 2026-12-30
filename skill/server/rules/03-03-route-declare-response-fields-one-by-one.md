---
title: Declare Response Fields One by One
titleKo: 필드를 하나씩 적는 응답
impact: HIGH
impactDescription: 표에 열을 더해도 응답으로 새지 않습니다
appliesWhen:
  - DB에서 읽은 행을 응답으로 내보낼 때
  - 응답에 필드를 더하거나 뺄 때
  - 응답에 들어가는 표에 열을 더할 때
reviewWith: route-keep-handlers-to-http, route-describe-every-field-with-an-example
tags: route, response, security
---

## Declare Response Fields One by One

**Impact: HIGH (표에 열을 더해도 응답으로 새지 않습니다)**

응답은 내보낼 필드를 하나씩 적은 객체이고 DB에서 읽은 행을 그대로 넘기지 않습니다.
응답 스키마를 선언해도 실행할 때 남는 필드가 지워지지 않습니다.

### 판단 기준

| 보내려는 값 | 처리 |
| --- | --- |
| 표의 행 | `build<이름>Response` function이 필드를 하나씩 옮깁니다 |
| 행의 목록 | 항목마다 같은 function을 씁니다 |
| 이미 응답의 모양으로 조립한 값 | 그대로 보냅니다 |
| 행에서 몇 필드만 뺀 값(`omit`) | 쓰지 않습니다. 새 열이 자동으로 나갑니다 |

function의 반환 타입에는 응답 스키마에서 끌어낸 타입을 적습니다.
옮기지 않고 빠뜨린 필드가 있으면 컴파일이 멈춥니다.

### 도구가 잡지 못하는 것

`@hono/zod-openapi`에서 확인한 동작입니다.

| 경우 | 결과 |
| --- | --- |
| 응답 스키마에 없는 필드가 본문에 있음 | 타입 검사를 통과하고 그대로 나갑니다 |
| 계약의 응답 가운데 본문 없는 응답(204)이 있음 | 다른 응답의 본문도 타입 검사를 하지 않습니다 |

그래서 필드를 옮기는 function과 응답을 스키마로 확인하는 테스트가 함께 필요합니다.
응답의 테스트는 테스트 규칙이 정합니다.

참고: [OWASP API3:2023: 대상의 속성 수준
권한](https://api-security.owasp.org/editions/2023/en/0xa3-broken-object-property-level-authorization/).

**Incorrect 1 (표의 행을 그대로 보내서 비밀번호 해시까지 나갑니다):**

<<< ../examples/route-declare-response-fields-one-by-one/01-incorrect.ts

**Correct 1 (내보낼 필드를 function에서 하나씩 적습니다):**

<<< ../examples/route-declare-response-fields-one-by-one/02-correct-1.ts

<<< ../examples/route-declare-response-fields-one-by-one/02-correct-2.ts
