---
title: Keep Handlers to HTTP
titleKo: HTTP의 번역만 맡는 핸들러
impact: HIGH
impactDescription: 후속 처리를 핸들러마다 기억하지 않고 같은 동작을 어디서 불러도 결과가 같습니다
appliesWhen:
  - "`*.route.ts`의 핸들러를 만들거나 고칠 때"
  - route 파일을 앱에 연결하는 방식을 바꿀 때
  - 사람과 스크립트, 역할처럼 요청한 쪽에 따라 요청의 규칙이 달라질 때
requiresSelected: layer-divide-by-what-code-depends-on
reviewWith: >-
  service-finish-one-action-in-one-service, route-answer-errors-in-one-shape,
  route-keep-each-contract-beside-its-handler
tags: route, hono
---

## Keep Handlers to HTTP

**Impact: HIGH (후속 처리를 핸들러마다 기억하지 않고 같은 동작을 어디서 불러도 결과가 같습니다)**

핸들러는 입력을 읽고, service 하나를 부르고, 거절과 성공을 HTTP로 옮기는 일만 합니다.
service를 둘 부르는 핸들러는 하나의 동작을 HTTP 안에서 조립하고 있습니다.

HTTP 계약은 주소, 요청, 응답, 접근 범위를 적은 OpenAPI operation입니다.

### 핸들러가 하는 일

| 차례 | 하는 일 | Hono |
| --- | --- | --- |
| 1 | 검증된 입력과 요청한 사람, 지금 시각을 읽습니다 | `context.req.valid("json")`, `getActor(context)`, `dayjs().toDate()` |
| 2 | service 하나를 부릅니다 | `await placeOrder(database, mailSender, {…})` |
| 3 | 거절을 한 줄로 옮깁니다 | `if (result.status !== "placed") return answerRefusal(context, result)` |
| 4 | 성공을 응답으로 옮깁니다 | `context.json(…, http_status.created)` |

### 핸들러에 두지 않는 것

| 핸들러에 있는 것 | 옮기는 자리 |
| --- | --- |
| 두 번째 service나 query 호출 | 둘을 부르는 service 하나 |
| 저장한 뒤 보내는 메일, 알림, 캐시 비우기 | 저장하는 service의 끝 |
| 저장된 값에 따른 거절 | service나 function |
| 요청한 쪽에 따라 다른 요청의 규칙 | service가 맨 앞에서 부르는 판단 function |
| 행 여럿을 거르거나 합치는 계산 | function |

행 하나를 응답 하나로 바꾸는 function은 핸들러에서 부릅니다. 목록이면 `map`으로 부릅니다.
어떤 필드를 내보낼지는 HTTP 계약이기 때문입니다(`route-declare-response-fields-one-by-one`).

### 요청한 쪽에 따라 다른 규칙

관리자는 고객을 지정해야 하고 고객은 지정할 수 없는 요청처럼, 지정하는 값이 요청한 쪽에 따라 달라지는 경우가 있습니다.
핸들러는 요청한 쪽을 service의 인자로 넘기기만 합니다.
service는 `_function`의 판단 함수를 맨 앞에서 부르고, 거절이면 그대로 돌려줍니다.
핸들러에서 거절하면 스크립트나 다른 service가 같은 동작을 부를 때 그 규칙을 지나칩니다.

### JSON이 아닌 입출력

| 주소 | 핸들러가 하는 일 |
| --- | --- |
| 파일을 받음 | 스키마에서 `multipart/form-data`로 파일의 크기와 종류를 거르고 `File`을 service에 넘깁니다 |
| 서명된 웹훅을 받음 | 본문을 글자 그대로 읽어 서명과 함께 그 통로의 service에 넘깁니다. 그 service가 서명을 확인하고 해석한 뒤 바꿀 표의 service를 부릅니다 |
| 오래 열린 연결(SSE, WebSocket) | service가 만든 구독 객체에 등록하고 온 값을 스트림에 적습니다. 끊기면 등록을 지웁니다 |

### route의 연결

route 파일은 의존을 받는 `create<모듈>Route` 함수 하나를 내보냅니다.
`app.ts`가 그 함수를 불러 `app.route("/", …)`로 연결합니다.
계약의 위치와 주소를 적는 방법은 `route-keep-each-contract-beside-its-handler`가 정합니다.

참고: [Hono 문서: 큰 앱을
`app.route()`로 나누기](https://hono.dev/docs/guides/best-practices#building-a-larger-application).

**Incorrect 1 (접수 메일을 핸들러가 기억해서 이어 붙입니다):**

<<< ../examples/route-keep-handlers-to-http/01-incorrect.ts

**Correct 1 (service 하나를 부르고 결과만 옮깁니다):**

<<< ../examples/route-keep-handlers-to-http/02-correct.ts

**Incorrect 2 (관리자와 고객에게 다른 규칙을 핸들러만 확인하고 service는 확인하지 않습니다):**

<<< ../examples/route-keep-handlers-to-http/03-incorrect.ts

**Correct 2 (service가 판단 함수를 맨 앞에서 부르고 핸들러의 거절은 한 줄입니다):**

<<< ../examples/route-keep-handlers-to-http/04-correct-1.ts

<<< ../examples/route-keep-handlers-to-http/04-correct-2.ts

<<< ../examples/route-keep-handlers-to-http/04-correct-3.ts

**Incorrect 3 (route 파일이 연결을 직접 만들어 테스트가 다른 DB를 넣지 못합니다):**

<<< ../examples/route-keep-handlers-to-http/05-incorrect.ts

**Correct 3 (의존을 받는 함수를 내보내고 `app.ts`가 연결합니다):**

<<< ../examples/route-keep-handlers-to-http/06-correct-1.ts

<<< ../examples/route-keep-handlers-to-http/06-correct-2.ts
