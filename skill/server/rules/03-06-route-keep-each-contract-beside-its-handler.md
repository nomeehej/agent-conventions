---
title: Keep Each Contract Beside Its Handler
titleKo: 핸들러 바로 앞에 적는 HTTP 계약
impact: MEDIUM
impactDescription: 주소 하나의 계약과 처리를 파일의 한 곳에서 읽습니다
appliesWhen:
  - "`*.route.ts`에 주소를 더하거나 HTTP 계약을 적는 위치를 바꿀 때"
  - HTTP 계약의 `path`를 적거나 고칠 때
reviewWith: route-keep-handlers-to-http, route-describe-each-operation-briefly
tags: route, openapi, hono
---

## Keep Each Contract Beside Its Handler

**Impact: MEDIUM (주소 하나의 계약과 처리를 파일의 한 곳에서 읽습니다)**

route 파일에서 내보내는 함수는 `create<모듈>Route`입니다.
계약은 함수 위의 상수로 빼지 않고 `.openapi(…)`의 첫 인자에 적습니다.
계약을 상수로 빼면 주소 하나를 읽을 때마다 파일의 두 곳을 오갑니다.

| 대상 | 기준 |
| --- | --- |
| 계약 | `.openapi(createApiRoute({…}), async (context) => {…})`. 한 곳에서만 쓰므로 이름을 붙이지 않습니다 |
| 주소가 여럿인 파일 | 같은 router에 `.openapi(…)`를 이어서 부릅니다 |
| `path` | 주소 전체를 적습니다. `/orders/{id}`입니다 |
| `app.ts`의 연결 | `app.route("/", createOrderRoute(…))`. 주소의 앞부분을 여기서 붙이지 않습니다 |
| 요청과 응답의 스키마 | `<모듈>.schema.ts`에 이름을 붙여 둡니다 |

`path`에 주소의 뒷부분만 적으면 계약만 읽어서는 주소를 알 수 없고, 주소로 검색해도 그 파일이 나오지 않습니다.

**Incorrect 1 (계약 둘이 함수 위에 있어서 핸들러를 읽을 때마다 위로 올라갑니다):**

<<< ../examples/route-keep-each-contract-beside-its-handler/01-incorrect.ts

**Correct 1 (계약 바로 뒤에 그 계약의 핸들러가 있습니다):**

<<< ../examples/route-keep-each-contract-beside-its-handler/02-correct.ts

**Incorrect 2 (`path`가 뒷부분뿐이라 `app.ts`를 함께 읽어야 주소를 압니다):**

<<< ../examples/route-keep-each-contract-beside-its-handler/03-incorrect.ts

**Correct 2 (`path`에 주소 전체를 적습니다):**

<<< ../examples/route-keep-each-contract-beside-its-handler/04-correct.ts
