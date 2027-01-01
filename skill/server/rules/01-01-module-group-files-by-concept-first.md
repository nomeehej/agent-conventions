---
layer: full
readWhen: 모듈 이름이 주소에서 안 나올 때
---

# 제품의 개념을 첫 기준으로 하는 서버 폴더

서버 코드는 개념의 모듈 `src/module/<단수>`에 한 단계로 묶고, 모듈 이름은 API 주소의 첫 명사(`/api`, `/v1`, `/admin`,
`/webhooks`는 건너뜀)입니다.
`src` 아래 폴더는 `module`, `http`, `database`, `util`, `constant`, `type`, `config`뿐입니다.

층을 먼저 나누면 기능 하나가 `route`, `service`, `query` 세 나무에 흩어져서 지울 때 하나를 빠뜨립니다.
TypeScript 규칙에서 말하는 소유자는 서버에서 모듈입니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"API 주소의 첫 마디인<br>제품의 명사인가?"} -- 예 --> r1("모듈 하나")
	q1 -- 아니요 --> q2{"다른 표에 딸리지<br>않은 표나 여러 모듈이<br>부르는 기능인가?"} -- 예 --> r1
	q2 -- 아니요 --> r2("그것을 쓰는<br>모듈 안의 파일")
```

첫 마디를 셀 때 버전(`/v1`), 통로(`/api`, `/webhooks`), 역할(`/admin`)을 나타내는 마디는 건너뜁니다.
첫 마디가 명사가 아니거나 부르는 사람을 가리키면(`/sign-up`, `/me`) 그 주소가 바꾸는 표의 모듈입니다.
바꾸는 표가 없으면 읽는 표의 모듈입니다.
표의 모듈과 딸린 표의 뜻은 5.3이 정합니다.

| 후보 | 모듈 |
| --- | --- |
| `/orders`로 시작하는 주소 | `order` |
| `/orders/{id}/notes` | `order`. 첫 마디가 `orders`입니다 |
| `/webhooks/payment` | `payment`. `webhooks`는 통로의 이름입니다 |
| `/me`, `/sign-up` | `user`. 둘 다 사용자 표를 읽거나 바꿉니다 |
| `/health` | `health`. 서버 자신의 상태를 답합니다 |
| 주소는 없고 다른 표에 딸리지도 않은 재고 표 | `stock` |
| 메일 보내기, 파일 저장, 로그, 요청 횟수 세기처럼 여러 모듈이 부르는 기능 | `mail`, `file`, `log`, `rate-limit` |
| 주문 취소, 주문 통계처럼 다른 개념의 동작 하나 | 모듈이 아닙니다. 그 개념의 모듈에 파일로 둡니다 |
| 층이나 성격의 이름(`common`, `shared`, `core`) | 모듈이 아닙니다 |

## `src` 아래 루트

| `src` 아래 | 담는 것 |
| --- | --- |
| `main.ts`, `app.ts` | 시작과 조립. 6.1이 정합니다 |
| `module` | 모듈마다 폴더 하나 |
| `http` | HTTP 프레임워크를 쓰면서 여러 모듈의 route가 함께 쓰는 것. 오류 응답의 스키마는 `http/api-error.schema.ts`, 오류 코드의 목록은 `http/_constant`, 타입은 `http/_type` |
| `database` | 연결, 표 정의(`table`), SQL 조각(`_sql`) |
| `util` | 도메인의 말이 없는 순수 함수 |
| `constant`, `type` | 프로젝트 전반의 상수와 계약 |
| `config` | 환경마다 달라지는 값 |

이 표에 없는 폴더는 `src` 바로 아래에 만들지 않습니다.
`service`, `route`, `query`, `common`, `shared`, `helper`, `lib`가 그 예입니다.
루트 폴더의 파일 이름도 내보낸 것의 이름이고, 스크립트는 `src` 옆의 `script`에 둡니다.

## 유의 사항

- 모듈은 한 단계로 나열합니다. `module/sales/order`처럼 묶는 폴더를 두지 않습니다. 어느 묶음인지 판단할 일이 늘어납니다.
- 모듈 이름은 제품에서 부르는 말의 단수입니다. 주소의 `orders`는 `order`입니다.
- 다른 모듈의 service, query, function은 가져다 씁니다. 모듈은 벽이 아니라 찾는 자리입니다.

참고: [Hono 문서: 자원마다 파일을 나누고 `app.route()`로
합치기](https://hono.dev/docs/guides/best-practices#building-a-larger-application),
[NestJS 문서: 기능 하나를 모듈 하나로 묶기](https://docs.nestjs.com/modules).

**Incorrect 1 (층을 먼저 나누어 주문 기능이 네 나무에 흩어집니다):**

```text
src/
├── route/order/order.route.ts
├── service/order/cancel-order.ts
├── query/order/lock-order.ts
├── function/order/validate-order-cancellation.ts
└── route/coupon/coupon.route.ts
```

**Correct 1 (개념을 먼저 나누어 주문 기능이 폴더 하나에 모입니다):**

```text
src/
├── main.ts
├── app.ts
├── module/
│   ├── order/
│   │   ├── order.route.ts
│   │   ├── order.schema.ts
│   │   ├── _service/cancel-order.ts
│   │   ├── _query/lock-order.ts
│   │   └── _function/validate-order-cancellation.ts
│   └── coupon/
│       └── coupon.route.ts
├── http/
└── database/
```

**Incorrect 2 (성격으로 지은 이름과 묶음 폴더는 새 파일의 자리를 정해 주지 못합니다):**

```text
src/module/
├── common/send-mail.ts
├── sales/
│   ├── order/
│   └── coupon/
└── order-cancel/cancel-order.ts
```

**Correct 2 (모듈은 제품과 바깥 기능의 이름으로 한 단계에 나열합니다):**

```text
src/module/
├── coupon/
├── mail/_service/create-mail-sender.ts
└── order/
    └── _service/cancel-order.ts
```
