---
name: Overview
label: 관리자 콘솔 색인. 화면, 라우트, 역할, 용어, 상태 전이, 제약, API 기준, 근거 자료, 규약
created: 2026-10-02
---

화면 둘. 둘 다 설계 중.

## Overview

| Screen | Route | Doc | Status |
| --- | --- | --- | --- |
| 주문 목록 | `orders` | [Orders list](screen/orders.md) | Design |
| 고객 상세 | `customers/:customerId` | [Customer detail](screen/customer-detail.md) | Design |

- 질의 = [Questions](questions.md)

## Routes

```text [src/routes.tsx]
admin/
└── RootFrame                    // 인증, 공통 틀
    ├── orders
    └── customers/:customerId
```

- 목록과 상세 사이 이동 약속 = [Shared Navigation](shared.md#navigation)

## Roles

프로젝트 역할 3개. 이름과 코드는 여기서만 정함. 화면별 권한 = 각 화면 설계서의 `Permissions`

| Role | Who | Code |
| --- | --- | --- |
| 관리자 | 설정, 모든 화면, 모든 처리 | `admin` |
| 운영자 | 주문과 고객 처리 | `operator` |
| 열람자 | 조회만 | `viewer` |

## Glossary

도메인 말의 뜻은 여기서만 정함. 화면 설계서는 링크만 걸음.

| Term | Meaning | Code |
| --- | --- | --- |
| 주문 | 고객이 한 번에 결제하는 상품 묶음 | `Order` |
| 주문 줄 | 주문에 담긴 상품 하나와 금액 | `OrderLine` |
| 주문 상태 | 주문이 어디까지 진행됐는지. 전이는 [Lifecycle](#lifecycle) | `OrderStatus` |

## Lifecycle

```mermaid
stateDiagram-v2
	state "결제 대기" as pending
	state "결제 완료" as paid
	state "배송 중" as shipped
	state "완료" as completed
	state "취소" as cancelled
	[*] --> pending
	pending --> paid: 결제
	pending --> cancelled: 취소
	paid --> shipped: 출고
	paid --> cancelled: 취소
	shipped --> completed: 도착
	completed --> [*]
	cancelled --> [*]
```

| From | To | Trigger | Who | Source |
| --- | --- | --- | --- | --- |
| `pending` | `paid` | 결제 | 시스템 | spec 10-01 |
| `pending` | `cancelled` | 취소 | `admin`, `operator` | 데모 09-30 |
| `paid` | `shipped` | 출고 | `operator` | 데모 09-30 |
| `paid` | `cancelled` | 취소 | `admin` | 데모 09-30 |
| `shipped` | `completed` | 도착 | 시스템 | spec 10-01 |

- `환불` = [Q1](screen/orders.md#q1)의 답이 올 때까지 도식에서 뺌

## Constraints

설계가 전제하는 제약. 수치와 대상으로 적음.

| Item | Constraint | Affects | Source |
| --- | --- | --- | --- |
| Data volume | 주문 20만 건. 목록은 서버 정렬과 서버 페이지만 | [Orders list](screen/orders.md) | 전달문 10-01 |
| Browsers | Chrome 120 이상, Edge 120 이상, Safari 17 이상 | 모든 화면 | 전달문 10-01 |
| Widths | 1024px 이상만 지원 | 모든 화면 | 전달문 10-01 |
| Performance | 목록 첫 표시 p95 1초 이내. 한 페이지 20건 기준 | [Orders list](screen/orders.md) | 전달문 10-01 |
| Security | 카드 번호는 어느 화면에도 싣지 않음. 결제 수단은 끝 네 자리만 | 모든 화면 | spec 10-01 |

## Data and API

- spec `openapi.json` 10-01, `npm run kubb:generate`
- endpoint 9. 앱이 부르는 것 7, 관리 전용 2

## Tests

```text [test/]
├── 1-orders/               // 주문 목록. integration, e2e
└── 2-customer-detail/      // 고객 상세
```

## Materials

| Source | Truth for | Where |
| --- | --- | --- |
| Figma 10-02 | 모양, 배치, 문구, 색, 표기 | 구역 절, 그림 |
| 데모 `orders-demo (3).html` 09-30 | 기능, 데이터, 계산 | 구역 절 |
| `openapi.json` 10-01 | endpoint, 필드 이름과 타입 | Data and API |
| 전달문 10-01 | 지원 환경, 데이터 규모, 성능 목표 | Constraints |

## Conventions

- `convention-react`, `convention-css`, `convention-typescript`, `convention-testing`
- 예외: 대기 자리 높이는 구역 컨테이너의 `min-height`

## Known gaps

- 없음

## Docs

- 설계 폴더: `docs/design/`
- 검사: `node script/blueprint/check-docs.mjs`
