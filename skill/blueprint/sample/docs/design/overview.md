---
name: Overview
label: 관리자 콘솔 쿠폰 관리 색인. 화면, 라우트, 역할, 용어, 상태 전이, 제약, API 기준, 근거 자료, 규약
created: 2026-12-02
---

화면 둘. 둘 다 설계 중.

## Overview

| Screen | Route | Doc | Status |
| --- | --- | --- | --- |
| 쿠폰 목록 | `coupons` | [Coupon list](screen/coupon-list.md) | Design |
| 쿠폰 등록 | `coupons/new` | [Coupon form](screen/coupon-form.md) | Design |

- 질의 = [Questions](questions.md)
- 공통 명세 = [Shared](shared.md)

## Routes

```text [src/routes.tsx]
admin/
└── RootFrame                    // 인증, 공통 틀
    └── coupons                  // 쿠폰 목록
        └── new                  // 쿠폰 등록
```

- 목록과 등록 사이 이동 약속 = [Shared Navigation](shared.md#navigation)
- 로그인 만료 = [Shared Errors](shared.md#errors)

## Roles

프로젝트 역할 3개. 이름과 코드는 여기서만 정함.
화면별 권한 = 각 화면 설계서의 `Permissions`

| Role | Who | Code |
| --- | --- | --- |
| 관리자 | 쿠폰 등록, 일시 중지, 재개 | `admin` |
| 운영자 | 쿠폰 조회, 일시 중지, 재개 | `operator` |
| 열람자 | 쿠폰 조회만 | `viewer` |

## Glossary

도메인 말의 뜻은 여기서만 정함.
화면 설계서는 링크만 걸음.

| Term | Meaning | Code |
| --- | --- | --- |
| 쿠폰 | 주문 때 고객에게 할인을 주는 코드 한 건 | `Coupon` |
| 쿠폰 코드 | 고객이 결제 때 입력하는 글자. 쿠폰마다 하나, 겹치지 않음 | `code` |
| 쿠폰 상태 | 쿠폰이 어디까지 진행됐는지. 전이는 [Lifecycle](#lifecycle) | `CouponStatus` |
| 할인 방식 | 정액은 금액만큼, 정률은 비율만큼 깎음 | `DiscountType` |
| 총 발급 수량 | 쿠폰 하나로 쓸 수 있는 총 횟수. 12-08 전 이름 = 발급 수량 | `quantity` |
| 사용 현황 | 사용한 횟수와 총 발급 수량 | `usedCount` |

## Lifecycle

```mermaid
stateDiagram-v2
	state "초안" as draft
	state "진행 중" as active
	state "일시 중지" as paused
	state "만료" as expired
	[*] --> draft
	[*] --> active
	draft --> active: 시작
	active --> paused: 중지
	paused --> active: 재개
	draft --> expired: 종료
	active --> expired: 종료
	paused --> expired: 종료
	expired --> [*]
```

| From | To | Trigger | Who | Source |
| --- | --- | --- | --- | --- |
| `draft` | `active` | 시작 | `admin` | 전달문 12-01 쿠폰 상태 |
| `active` | `paused` | 중지 | `admin`, `operator` | 전달문 12-01 쿠폰 상태 |
| `paused` | `active` | 재개 | `admin`, `operator` | 전달문 12-01 쿠폰 상태 |
| `draft` | `expired` | 종료 | 시스템 | 전달문 12-01 쿠폰 상태 |
| `active` | `expired` | 종료 | 시스템 | 전달문 12-01 쿠폰 상태 |
| `paused` | `expired` | 종료 | 시스템 | 전달문 12-01 쿠폰 상태 |

- `[*]` → `draft` = 초안 저장, `[*]` → `active` = 등록. [Coupon form](screen/coupon-form.md#form-actions)
- `draft` → `active` 시작 화면 = 이번 범위 밖. 전이만 적음

## Constraints

설계가 전제하는 제약. 수치와 대상으로 적음.

| Item | Constraint | Affects | Source |
| --- | --- | --- | --- |
| Data volume | 쿠폰 5만 건. 목록은 서버 페이지만 | [Coupon list](screen/coupon-list.md) | 전달문 12-01 환경 |
| Browsers | Chrome 120 이상, Edge 120 이상 | 모든 화면 | 전달문 12-01 환경 |
| Widths | 1024px 이상만 지원 | 모든 화면 | 전달문 12-01 환경 |
| Performance | 목록 첫 표시 1초 이내. 한 페이지 20건 기준 | [Coupon list](screen/coupon-list.md) | 전달문 12-01 환경 |

## Data and API

- spec `openapi-coupons.yaml` 12-01, 커밋 `b7c41d9e`, `npm run kubb:generate`
- 응답 캡처 `capture-coupons.json` 12-03, BE dev server. 필드 값과 모양의 확인 자료
- 앱이 부르는 endpoint 3. spec에 있는 것 2, 없는 것 1
- spec에 없는 것 = 쿠폰 상태 변경 `PATCH /api/coupons/{couponId}/status`
- 상태 변경 endpoint 모양은 FE 제안. BE 확정 전. [Expected from BE](screen/coupon-list.md#expected-from-be)
- spec과 캡처가 다른 필드 = `quantity`. [B4](screen/coupon-list.md#b4)

## Tests

```text [test/]
├── 1-coupon-list/       // 쿠폰 목록. integration, e2e
└── 2-coupon-form/       // 쿠폰 등록. integration, e2e
```

## Materials

근거 자료 4종. 항목마다 기준이 다르면 이 표로 정함.

| Source | Truth for | Where |
| --- | --- | --- |
| Figma 12-08 | 모양, 배치, 문구, 색, 표기 | 구역 절, 그림 |
| 전달문 12-01, 12-08 | 기능 범위, 지원 환경, 데이터 규모. Figma에 없는 문구 | `Scope`, `Constraints`, `Copy` |
| `openapi-coupons.yaml` 12-01 | endpoint, 필드 이름과 타입, 입력 규칙 | `Data and API`, `Validation` |
| 응답 캡처 `capture-coupons.json` 12-03 | 실제 값, 응답 모양 | `Data and API` |

- 전달문 = 근거. 가리키는 근거 자료가 있으면 그 자료로 확정
- 사용자가 정한 것 = 자동으로 안 뒤집음 → R. [Q1](screen/coupon-list.md#q1)의 답과 Figma 12-08 메모가 다름 → [R6](screen/coupon-list.md#r6)
- 열 순서, 열 머리 글 = Figma (배치, 문구)
- 안쪽 간격 = 프로젝트 기본값
- 정률 할인 상한 = spec (입력 규칙) 90. 전달문 100과 다름 → [Q3](screen/coupon-form.md#q3)
- 총 발급 수량 = spec 정수, 캡처 `null` 1건 → [B4](screen/coupon-list.md#b4)
- 상태 변경 endpoint = spec에 없음 → mock

## Conventions

- `convention-blueprint`, `convention-react`, `convention-css`, `convention-typescript`, `convention-testing`
- 예외 없음

## Known gaps

- 없음

## Docs

- 설계 폴더: `docs/design/`
- 검사: `node script/blueprint/check-docs.mjs`
