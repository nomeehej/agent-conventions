---
layer: full
readWhen: 값, 타입, 공용 코드의 자리나 모듈이 갈릴 때
---

# 의존하는 것을 묻는 순서로 정하는 새 파일의 자리

새 코드의 자리는 의존하는 것이 정합니다. 표 정의는 `database/table`, HTTP는 route(공용이면 `http`), 요청과 응답의 모양은
`<모듈>.schema.ts`, 실행하는 SQL은 `_query`, 안 하는 조각은 `database/_sql`(한 query용은 그 안), `database`, 바깥, 난수,
상태 객체는 `_service`, 나머지 함수는 `_function`입니다.
모듈은 상태를 바꾸면 바꾸는 표의, 읽으면 `from` 표의 주인입니다.

층을 먼저 정하고 모듈을 다음에 정합니다.

## 판단 기준

파일이 아니라 함수, 값, 타입 하나를 놓고 위에서부터 묻습니다. 처음 `예`가 나오는 줄이 층입니다.

| 순서 | 질문 | 자리 |
| --- | --- | --- |
| 1 | 앱을 조립하거나 프로세스를 시작하는가 | `app.ts`, `main.ts`, `script` |
| 2 | 표 정의이거나 DB 연결을 만드는가 | `database/table`, `database/create-database.ts` |
| 3 | HTTP 프레임워크의 context, middleware, OpenAPI 계약을 쓰는가 | `<모듈>.route.ts`. 여러 모듈이 쓰면 `http` |
| 4 | 요청이나 응답의 모양인가 | `<모듈>.schema.ts`. 모든 응답이 쓰는 오류 모양은 `http` |
| 5 | ORM이나 표를 값으로 쓰고 실행까지 하는가 | `_query` |
| 6 | ORM이나 표를 값으로 쓰고 실행하지 않는가 | `database/_sql`. 한 query만 쓰면 그 query 안 |
| 7 | `database`를 받거나, 바깥과 말하거나, 난수를 쓰거나, 상태를 가진 객체를 만드는가 | `_service` |
| 8 | 그 밖의 함수인가 | `_function`. 도메인의 말을 지워도 뜻이 남으면 `util` |
| 9 | 값이나 타입인가 | `_constant`, `_type`. 프로젝트 전반이면 `constant`, `type`. 한 파일만 쓰면 그 파일 위쪽 |

한 함수가 두 줄의 일을 하면 자리를 정하기 전에 함수를 나눕니다(2.1).
요청 횟수를 세는 middleware라면 세는 객체를 만드는 함수는 7, 그 객체를 부르는 middleware는 3입니다.
`util`로 올리는 기준은 typescript 3.6을 따릅니다.
바깥은 이 프로세스와 DB를 뺀 나머지입니다. 다른 서버, 파일, 메일, 소켓이 그 예입니다.

## 모듈의 선택

| 층 | 모듈 |
| --- | --- |
| route, schema | 주소가 정합니다(1.1) |
| 표에 쓰거나 행을 잠그는 query | 그 표의 주인. 주인은 5.3이 정합니다 |
| 읽는 query | `from`에 적은 표의 주인. 조인한 표는 세지 않습니다. 표가 없으면(`select 1`) 부르는 service의 모듈 |
| 상태를 바꾸는 service | 바꾸는 표의 주인. 둘 이상이면 사용자가 바꾸려고 한 것, 사람이 부르지 않으면 맨 먼저 바꾸는 표 |
| 그 밖의 service, function, 상수, 타입 | 아래 표를 봅니다 |

| 이름에 든 개념 | 모듈 |
| --- | --- |
| 모듈인 개념이 있음(`formatOrdersCsv`) | 그 모듈. 둘 이상이면 앞에 나온 개념입니다. `sendOrderMail`과 `OrderWithUser`는 `order`입니다 |
| 없고 한 모듈만 씀(`validatePassword`, `image_type_list`) | 쓰는 모듈 |
| 없고 여러 모듈이 부름(`logError`, `createRateLimiter`) | 그 기능의 이름. `log`, `rate-limit`입니다 |

## 유의 사항

- 두 모듈이 함께 쓰는 파일도 한 모듈에 둡니다. 부르는 곳이 늘어도 옮기지 않습니다.

**Correct (만들 파일마다 처음 걸리는 질문과 모듈을 적으면 자리가 하나로 정해집니다):**

```text
주문 목록을 CSV 문자열로 바꾸는 함수
  8. 그 밖의 함수, 이름에 든 개념은 주문     → module/order/_function/format-orders-csv.ts

여러 route가 쓰는, 로그인한 사람을 context에서 꺼내는 함수
  3. context를 씀, 여러 모듈이 씀            → http/get-actor.ts

상품별 매출을 주문 표에서 더하고 재고 표의 이름을 조인하는 함수
  5. ORM으로 실행함, from은 주문 표          → module/order/_query/load-product-sales.ts

두 query가 쓰는, 매출로 세는 주문의 where 조건을 만드는 함수
  6. ORM을 쓰지만 실행하지 않음              → database/_sql/build-sale-condition.ts

문자 메시지를 보내는 회사의 API를 부르는 객체
  7. 바깥과 말함, 여러 모듈이 부르는 기능    → module/sms/_service/create-sms-sender.ts

주문을 받으면서 재고를 줄이는 동작
  7. database를 받음, 사용자가 한 일은 주문  → module/order/_service/place-order.ts

요청 스키마와 상품 안내 응답이 함께 쓰는, 한 번에 주문할 수 있는 수량
  9. 값, 이름에 든 개념은 주문               → module/order/_constant/order.ts
```
