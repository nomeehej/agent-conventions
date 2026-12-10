---
name: Orders list
label: 주문 목록. 조건 팝오버, 주문 표, 상세 이동
created: 2026-10-02
revised: 2026-10-08
---

Design. Figma 10-02, spec 10-01, 데모 3.
조건으로 거른 [주문](../overview.md#glossary)을 보는 표. 행을 누르면 주문 상세.

## Overview

구역 2개, 화면 위에서 아래 순서.

| # | Region | Content |
| --- | --- | --- |
| 1 | [Condition popover](#condition-popover) | 상태, 기간, 고객명. 적용 때만 목록 갱신 |
| 2 | [Orders table](#orders-table) | 11열, 정렬, 페이지, 행 누름 |

- 대기, 빈 값, 실패 = [Loading, empty and errors](#loading-empty-and-errors). 완료 기준 = [Scope](#scope)
- 링크 걸린 글, 규칙, 부품은 여러 화면이 같이 씀. 정의는 [Shared](../shared.md)

## Scope

- In = [Overview](#overview)의 구역 2개. 정렬은 서버 정렬만
- Out = 환불 승인과 거절
- Done when
  - [Scenarios](#scenarios) 표 전부 통과
  - 디자이너 승인. Figma 10-02와 화면을 나란히 비교

## Plan

구현 순서와 단계마다 검사 방법. Depends on = 그 단계가 기다리는 열린 질의.

| Stage | Work | Depends on | Check | Status |
| --- | --- | --- | --- | --- |
| 0 | 준비. `ui/popover` 승격 | — | `npx tsc -b` | Done 2026-10-03 |
| 1 | 조건 팝오버 | — | `npm run test:integration -- orders` | Ready |
| 2 | 주문 표 | [Q1](#q1) | `npm run test:integration -- orders` | Blocked |

막는 것 = 2단계 → [Questions](#questions)

## Questions

열린 것 1개, 풀린 것 1개. 줄을 누르면 질의가 열림.

<details id="q1">
<summary><b>Q1</b> 환불 주문을 목록에 포함하나요? <code>Waiting on plan</code></summary>

| To | Blocks | Where |
| --- | --- | --- |
| 기획 | Plan 2단계 | [Orders table](#orders-table) › 환불 행 |

| Option | Answer | FE change |
| --- | --- | --- |
| A ![FE 추천](../img/star.svg) | 포함. 상태 칩 `환불`로 구분 | 칩 하나 |
| B | 제외. 환불 탭을 따로 둠 | 탭과 조회 하나 |

- Why = 데모 3이 포함

</details>

<details id="d2">
<summary><b>D2</b> 조건 설정 = 모달 아닌 팝오버 <code>Dev decision 2026-10-02</code></summary>

| Asked | Answer |
| --- | --- |
| 조건 설정을 띄우는 꼴 | 버튼에 붙는 팝오버. 표를 가리지 않음 |

</details>

# Screen

## Condition popover

조건은 적용 버튼에서만 목록에 반영.

![조건 팝오버 Figma 10-02](../img/orders/figma-condition.png)

| # | Part | Rule | Figma |
| --- | --- | --- | --- |
| 1 | 조건 칸 3개 | 상태 select, 기간, 고객명. 빈 칸 = 조건 없음 | [![](../img/figma.svg) 12:350](https://www.figma.com/design/Ab12Cd34Ef56Gh78Ij90Kl/admin?node-id=12-350) |
| 2 | 적용, 초기화 | 적용 = 주소에 반영 → 목록 조회. 초기화 = 빈 칸으로 | [![](../img/figma.svg) 12:356](https://www.figma.com/design/Ab12Cd34Ef56Gh78Ij90Kl/admin?node-id=12-356) |

```text [src/page/orders/condition-popover.tsx]
├── ConditionPopover   // 적용, 초기화. 입력 중 값은 폼
└── ConditionFields    // 조건 칸 3개
```

```mermaid
flowchart LR
	draft("입력 중") -->|적용| applied("주소 조건") --> table("표 조회")
	draft -->|닫기| applied
```

## Orders table

서버 정렬과 페이지. 행 어디를 눌러도 주문 상세.

| # | Part | Rule | Figma |
| --- | --- | --- | --- |
| 1 | 열 머리 | 11열. 머리 누름 = [서버 정렬, 오름 → 내림 → 없음](../shared.md#toNextSortParams) | [![](../img/figma.svg) 12:344](https://www.figma.com/design/Ab12Cd34Ef56Gh78Ij90Kl/admin?node-id=12-344) |
| 2 | 행 | 누름 = 주문 상세 `orders/:orderId`. 열람자는 제외 = [Permissions](#permissions) | [![](../img/figma.svg) 12:345](https://www.figma.com/design/Ab12Cd34Ef56Gh78Ij90Kl/admin?node-id=12-345) |

| API | Hook | For |
| --- | --- | --- |
| `GET /api/orders` | `useGetOrders` | 행, 총 건수. 실패는 표 경계로 |

## Responsive

1280px 아래에서 표만 열이 줄어듦. 지원 폭 = [Constraints](../overview.md#constraints)

| Width | Region | Change |
| --- | --- | --- |
| 1280px 이상 | [Orders table](#orders-table) | 11열 전부 |
| 1024px 이상 1280px 미만 | [Orders table](#orders-table) | 배송지, 메모 열 숨김. 숨긴 값은 주문 상세에서 봄 |

## Loading, empty and errors

표만 오류 경계. 조건 팝오버는 표가 실패해도 남음.

| Region | 대기 | 빈 값 | 실패 | Check |
| --- | --- | --- | --- | --- |
| [Orders table](#orders-table) | 대기 행 8줄 | 안내와 초기화 버튼 | 표 자리만 다시 시도. 코드별 반응 = [Errors](#errors) | [ORD-011](#test-ord-011)<br>[ORD-012](#test-ord-012) |

## Permissions

열람자만 고객명을 가리고 상세로 가지 못함. 역할 정의 = [Roles](../overview.md#roles)

| Role | Sees | Can do |
| --- | --- | --- |
| `admin`, `operator` | 주문 표 11열 | 조회, 상세 이동 |
| `viewer` | 주문 표 11열 중 고객명은 `***` | 조회 |

| Region | Who | Without permission |
| --- | --- | --- |
| [Orders table](#orders-table) | 역할 없음 | 표 자리에 안내. 조회 호출 없음<br>주문을 볼 권한이 없습니다. |
| [Orders table](#orders-table) | `viewer` | 행 누름 = 이동 없음 |
| [Condition popover](#condition-popover) | 역할 없음 | 숨김 |

## Validation

조건 칸 2개에 검증 규칙. 서버 400 = [Errors](#errors)

| Field | Rule | When | Message | Check |
| --- | --- | --- | --- | --- |
| 기간 | 시작일이 종료일보다 늦지 않음 | 포커스 이탈 | 시작일은 종료일보다 늦을 수 없습니다. | [ORD-016](#test-ord-016) |
| 고객명 | 50자 이하 | 입력 중 | 고객명은 50자까지 입력할 수 있습니다. | [ORD-017](#test-ord-017) |

## Copy

오류 글 = [Errors](#errors), 검증 글 = [Validation](#validation), 권한 없음 글 = [Permissions](#permissions)

| Region | Where | Text |
| --- | --- | --- |
| [Orders table](#orders-table) | 빈 목록 | 조건에 맞는 주문이 없습니다. |

# Structure

## Reuse

이미 있는 부품을 쓰는 자리.

| Need | Use | Where |
| --- | --- | --- |
| 표, 페이지 | `ui/table`, `ui/pagination` | [Orders table](#orders-table) |
| 조건 팝오버 | `ui/popover` | [Condition popover](#condition-popover) |

## Data and API

| Endpoint | Caller | Query ← Source |
| --- | --- | --- |
| `GET /api/orders` | 표 | `status` ← 주소. `page`* ← 주소 |

- `*` = spec 필수

### Mock

| API | Response | File |
| --- | --- | --- |
| `/api/orders` | BE 전 = Kubb 생성기 위 상태 섞인 20건 | `mock-orders.ts` |

| Case | API | Override | Check |
| --- | --- | --- | --- |
| 주문 없음 | `/api/orders` | `items` = `[]` | [ORD-012](#test-ord-012) |
| 조회 400 | `/api/orders` | 400 | [ORD-013](#test-ord-013) |
| 조회 403 | `/api/orders` | 403 | [ORD-014](#test-ord-014) |
| 조회 500 | `/api/orders` | 500 | [ORD-015](#test-ord-015) |

## Errors

조회 실패는 표 자리만 바뀜. 401과 네트워크 끊김은 [Shared](../shared.md#errors)의 반응과 글.

| Endpoint | Status or code | Reaction | Copy | Check |
| --- | --- | --- | --- | --- |
| `GET /api/orders` | 400 | 조건 팝오버를 열고 서버가 가리킨 칸에 오류 표시 | 입력한 조건을 확인해 주세요. | [ORD-013](#test-ord-013) |
| `GET /api/orders` | 403 | 표 자리에 권한 없음 화면. [Without permission](#permissions) | [Without permission](#permissions)의 글 | [ORD-014](#test-ord-014) |
| `GET /api/orders` | 5xx | 표 자리만 다시 시도. 조건 팝오버는 유지 | 주문을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요. | [ORD-015](#test-ord-015) |

## State

| Key | Default | Changed by |
| --- | --- | --- |
| `status`, `from`, `to` | 없음 = 전체 | 적용, 초기화 |

- `status` 값 = [Lifecycle](../overview.md#lifecycle)의 주문 상태

## Rules

| Rule | Detail | Code |
| --- | --- | --- |
| 정렬 | 11열 중 9열. [서버 정렬, 오름 → 내림 → 없음](../shared.md#toNextSortParams) | `toNextSortParams` |

## Tree

```text [src/page/orders/]
├── orders-page.tsx            // 진입. 표 경계
├── condition-popover.tsx     // 조건
└── orders-table.tsx          // 표, 페이지
```

# Check

## Scenarios

구현 전에 적는 완료 기준. 테스트 제목 = `[ID] 문장` 그대로.

| ID | Region | Scenario | Tag | Layer |
| --- | --- | --- | --- | --- |
| <a id="test-ord-011"></a>ORD-011 | [Loading, empty and errors](#loading-empty-and-errors) | 첫 조회 중에는 대기 행 8줄이 표시된다 | mid | integration |
| <a id="test-ord-012"></a>ORD-012 | [Orders table](#orders-table) | 주문이 없으면 안내와 초기화 버튼이 표시된다 | mid<br>negative | integration |
| <a id="test-ord-013"></a>ORD-013 | [Errors](#errors) | 목록 조회가 400이면 조건 팝오버의 해당 칸에 오류가 표시된다 | mid<br>negative | integration |
| <a id="test-ord-014"></a>ORD-014 | [Errors](#errors) | 목록 조회가 403이면 표 자리에 권한 없음 안내가 표시된다 | mid<br>negative | integration |
| <a id="test-ord-015"></a>ORD-015 | [Errors](#errors) | 목록 조회가 500이면 표 자리만 다시 시도가 표시된다 | mid<br>negative | integration |
| <a id="test-ord-016"></a>ORD-016 | [Validation](#validation) | 시작일이 종료일보다 늦으면 포커스를 옮길 때 오류 글이 표시된다 | mid<br>negative | integration |
| <a id="test-ord-017"></a>ORD-017 | [Validation](#validation) | 고객명이 50자를 넘으면 입력하는 동안 오류 글이 표시된다 | mid<br>negative | integration |
| <a id="test-ord-018"></a>ORD-018 | [Permissions](#permissions) | 열람자에게는 고객명이 가림 표시로 나타난다 | high | integration |
| <a id="test-ord-019"></a>ORD-019 | [Permissions](#permissions) | 열람자가 행을 눌러도 주문 상세로 이동하지 않는다 | mid | integration |
| <a id="test-ord-020"></a>ORD-020 | [Responsive](#responsive) | 폭이 1280px 미만이면 배송지와 메모 열이 표시되지 않는다 | low | integration |

# Reference

## Sources

<details open>
<summary>Read sources</summary>

- Figma 10-02 [주문 목록 섹션](https://www.figma.com/design/Ab12Cd34Ef56Gh78Ij90Kl/admin?node-id=12-340)
- 데모 `orders-demo (3).html` 09-30
- spec `openapi.json` 10-01, 커밋 `e2a8cf31`

</details>
