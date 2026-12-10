---
name: Coupon list
label: 쿠폰 목록. 조건 줄, 쿠폰 표, 일시 중지와 재개
created: 2026-12-02
revised: 2026-12-09
---

상태와 검색어로 거른 [쿠폰](../README.md#glossary) 표.
진행 중 쿠폰의 일시 중지와 재개.
쿠폰 등록 화면으로 이동.

> Design. 열린 질의 [B4](../questions.md#b4), [R6](../questions.md#r6). 가정 3(B4, R6, 상태 변경 API), 미정 0. Figma 12-08, spec 12-01, 캡처 12-03, 전달문 12-08

## Scope

- 포함
  - 구역 2개, 화면 위에서 아래 순서
  - [Filter bar](#filter-bar). 상태, 검색어, 조회와 초기화, 쿠폰 등록 버튼
  - [Coupons table](#coupons-table). 7열, 상태 칩, 페이지, 일시 중지와 재개
  - `admin`, `operator`의 일시 중지와 재개
- 제외 = 쿠폰 상세, 쿠폰 수정, 쿠폰 삭제, 초안 쿠폰 시작
- 완료 조건
  - [Scenarios](#scenarios) 표 전부 통과
  - 디자이너 승인. Figma 12-08과 화면을 나란히 비교
  - 상태 선택 기본값 = [R6](../questions.md#r6)의 답대로
- 링크 걸린 글, 규칙, 부품은 여러 화면이 같이 씀. 정의는 [Shared](../../design/shared.md)

# Screen

## Filter bar

조건은 조회 버튼에서만 목록에 반영.
조건은 주소에 보관.

![조건 줄 Figma 12-08](../../design/img/coupon-list/figma-filter.png)

| # | 부품 | 규칙 | Figma |
| --- | --- | --- | --- |
| 1 | <a id="filter-status"></a>상태 선택 | 전체, 초안, 진행 중, 일시 중지, 만료<br>기본값 = 전체 (가정, [R6](../questions.md#r6)). [Q1](../questions.md#q1)의 답 | [![](../../design/img/figma.svg) 20:112](<../../../materials/10-01 쿠폰 목록.svg#node-20-112>)<br>[![](../../design/img/figma.svg) 20:119](<../../../materials/10-01 쿠폰 목록.svg#node-20-119>) 메모 |
| 2 | 검색어 | 쿠폰 코드나 이름의 일부<br>빈 칸 = 조건 없음<br>화면 검증 없음<br>칸 안내 글 = 코드 또는 이름 | [![](../../design/img/figma.svg) 20:114](<../../../materials/10-01 쿠폰 목록.svg#node-20-114>) |
| 3 | 조회, 초기화 | 조회 = 주소에 반영 → 목록 조회, 1페이지<br>초기화 = 기본 조건으로 | [![](../../design/img/figma.svg) 20:116](<../../../materials/10-01 쿠폰 목록.svg#node-20-116>) |
| 4 | 쿠폰 등록 | 누름 = [등록 화면으로 이동](../../design/shared.md#goToCouponForm)<br>`admin`만. [Permissions](#permissions) | [![](../../design/img/figma.svg) 20:118](<../../../materials/10-01 쿠폰 목록.svg#node-20-118>) |

```mermaid
flowchart LR
	draft("입력 중") -->|조회| applied("주소 조건") --> table("표 조회")
	draft -->|초기화| basic("기본 조건") --> table
```

## Coupons table

서버 페이지.
상태 칩 색으로 상태를 구분.
작업 열에서 일시 중지와 재개.

![쿠폰 표 Figma 12-08](../../design/img/coupon-list/figma-table.png)

| # | 부품 | 규칙 | Figma |
| --- | --- | --- | --- |
| 1 | 열 머리 | 7열 = 상태, 쿠폰 코드, 쿠폰명, 할인, 사용 기간, 사용 현황, 작업<br>`viewer`는 작업 열 없이 6열<br>지원 폭 전체에서 열이 모두 보임. [Constraints](../README.md#constraints) | [![](../../design/img/figma.svg) 20:131](<../../../materials/10-01 쿠폰 목록.svg#node-20-131>) |
| 2 | 상태 칩 | 초안 = 회색 테두리<br>진행 중 = 파랑<br>일시 중지 = 주황<br>만료 = 회색 | [![](../../design/img/figma.svg) 20:151](<../../../materials/10-01 쿠폰 목록.svg#node-20-151>)<br>[![](../../design/img/figma.svg) 20:154](<../../../materials/10-01 쿠폰 목록.svg#node-20-154>) 일시 중지 |
| 3 | <a id="coupons-usage"></a>사용 현황 | `사용 수 / 총 발급 수량`<br>총 발급 수량이 없으면 `사용 수 / 제한 없음` (가정, [B4](../questions.md#b4)) | [![](../../design/img/figma.svg) 20:152](<../../../materials/10-01 쿠폰 목록.svg#node-20-152>) |
| 4 | 작업 | 작업 버튼은 상태에 따라 다름. 진행 중 = 일시 중지, 일시 중지 = 재개<br>초안과 만료 = 버튼 없음<br>누름 = 확인 창 없이 바로 요청 | [![](../../design/img/figma.svg) 20:153](<../../../materials/10-01 쿠폰 목록.svg#node-20-153>) |
| 5 | 페이지 | 총 건수 글<br>번호 누름 = 주소 `page` 반영 | [![](../../design/img/figma.svg) 20:170](<../../../materials/10-01 쿠폰 목록.svg#node-20-170>) |

| API | 훅 | 용도 |
| --- | --- | --- |
| `GET /api/coupons` | `useGetCoupons` | 행, 총 건수. 실패는 표 경계로 |
| `PATCH /api/coupons/{couponId}/status` | `usePatchCouponStatus` | 일시 중지, 재개. spec 대기. [Data and API](#data-and-api) |

```mermaid
flowchart LR
	press("작업 누름") --> request("상태 변경 요청") -->|성공| row("행 칩 갱신")
	request -->|409| reload("목록 다시 조회") --> expired("행 만료 표시")
```

### Loading, empty and errors

표만 오류 경계.
조건 줄은 표가 실패해도 남음.

| 대기 | 빈 값 | 실패 | 검사 |
| --- | --- | --- | --- |
| 대기 행 8줄 | 안내와 초기화 버튼 | 표 자리만 다시 시도. 코드별 반응 = [Errors](#errors) | [CPL-011](#test-cpl-011)<br>[CPL-012](#test-cpl-012) |

### Copy

오류 글 = [Errors](#errors), 권한 없음 글 = [Permissions](#permissions)

| 위치 | 글 |
| --- | --- |
| 총 건수 | 총 {total}건 |
| 총 발급 수량이 없는 사용 현황 | {사용 수} / 제한 없음 |
| 빈 목록 | 조건에 맞는 쿠폰이 없습니다. |
| 일시 중지 성공 | 쿠폰을 일시 중지했습니다. |
| 재개 성공 | 쿠폰을 다시 시작했습니다. |

## Permissions

운영자는 등록 버튼이 없음.
열람자는 작업 열도 없음.
역할 정의 = [Roles](../README.md#roles)

| 역할 | 보는 것 | 할 수 있는 것 |
| --- | --- | --- |
| `admin` | 쿠폰 표 7열, 쿠폰 등록 버튼 | 조회, 등록 이동, 일시 중지, 재개 |
| `operator` | 쿠폰 표 7열 | 조회, 일시 중지, 재개 |
| `viewer` | 쿠폰 표 6열. 작업 열 없음 | 조회 |

| 구역 | 대상 | 권한이 없을 때 |
| --- | --- | --- |
| [Coupons table](#coupons-table) | 역할 없음 | 표 자리에 안내. 조회 호출 없음<br>쿠폰을 볼 권한이 없습니다. |
| [Coupons table](#coupons-table) | `viewer` | 작업 열 숨김 |
| [Filter bar](#filter-bar) | `operator`, `viewer` | 쿠폰 등록 버튼 숨김 |
| [Filter bar](#filter-bar) | 역할 없음 | 숨김 |

# Build

여기부터는 구현하는 사람이 읽는 내용.

## Data and API

| 엔드포인트 | 호출부 | 쿼리 ← 출처 |
| --- | --- | --- |
| `GET /api/coupons` | 표 | `status` ← 주소. `keyword` ← 주소. `page`* ← 주소. `size` = 20 고정 |
| `PATCH /api/coupons/{couponId}/status` (가정, spec 대기) | 작업 버튼. 일시 중지, 재개 | 본문 `status` ← 누른 작업 (`paused`, `active`)<br>응답 200, 갱신한 쿠폰<br>만료된 쿠폰이면 409 `COUPON_EXPIRED`<br>spec 없음. BE 확정 전 |

- `*` = spec 필수

| 필드 | 모양 | 확인 |
| --- | --- | --- |
| `startDate`, `endDate` | `2026-12-01` | 캡처 `capture-coupons.json` 2026-12-03 |
| `status` | `draft`, `active`, `paused`, `expired` | 캡처 `capture-coupons.json` 2026-12-03. 4값 전부 |
| `usedCount` | 정수 | 캡처 `capture-coupons.json` 2026-12-03 |
| `quantity` | 정수. `null` 1건 | 캡처 `capture-coupons.json` 2026-12-03. spec은 정수 필수. [사용 현황](#coupons-usage) |
| 상태 변경 응답 | `Coupon`. spec 대기 | [Follow-up](#follow-up) |

### Mock

| API | 응답 | 파일 |
| --- | --- | --- |
| `/api/coupons` | BE 전 = Kubb 생성기 위 상태 섞인 20건 | `mock-coupons.ts` |
| `/api/coupons/{couponId}/status` | 200과 갱신한 쿠폰 | `mock-coupon-status.ts` |

| 경우 | API | 덮어쓰기 | 검사 |
| --- | --- | --- | --- |
| 쿠폰 없음 | `/api/coupons` | `items` = `[]` | [CPL-012](#test-cpl-012) |
| 총 발급 수량 없음 | `/api/coupons` | `items[0].quantity` = `null` | [CPL-016](#test-cpl-016) |
| 조회 403 | `/api/coupons` | 403 | [CPL-017](#test-cpl-017) |
| 조회 500 | `/api/coupons` | 500 | [CPL-018](#test-cpl-018) |
| 중지 중 만료 | `/api/coupons/{couponId}/status` | 409 `COUPON_EXPIRED` | [CPL-022](#test-cpl-022) |
| 중지 403 | `/api/coupons/{couponId}/status` | 403 | [CPL-023](#test-cpl-023) |
| 중지 500 | `/api/coupons/{couponId}/status` | 500 | [CPL-024](#test-cpl-024) |

## Errors

조회 실패는 표 자리만 바뀜.
401과 네트워크 끊김은 [Shared](../../design/shared.md#errors)의 반응과 글.

| 엔드포인트 | 상태 또는 코드 | 반응 | 글 | 검사 |
| --- | --- | --- | --- | --- |
| `GET /api/coupons` | 403 | 표 자리에 권한 없음 안내. [권한이 없을 때](#permissions) | [권한이 없을 때](#permissions)의 글 | [CPL-017](#test-cpl-017) |
| `GET /api/coupons` | 5xx | 표 자리만 다시 시도. 조건 줄은 유지 | 쿠폰을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요. | [CPL-018](#test-cpl-018) |
| `PATCH /api/coupons/{couponId}/status` | 403 | 행은 그대로. 오류 안내 | 상태를 바꿀 권한이 없습니다. | [CPL-023](#test-cpl-023) |
| `PATCH /api/coupons/{couponId}/status` | 409 `COUPON_EXPIRED` | 목록을 다시 조회. 그 행이 서버 상태인 만료로 바뀜 | 이미 만료된 쿠폰입니다. 목록을 새로 불러왔습니다. | [CPL-022](#test-cpl-022) |
| `PATCH /api/coupons/{couponId}/status` | 5xx | 행은 그대로. 오류 안내 | 상태를 바꾸지 못했습니다. 잠시 뒤 다시 시도해 주세요. | [CPL-024](#test-cpl-024) |

## State

| 키 | 기본값 | 바꾸는 것 |
| --- | --- | --- |
| `status` | 없음 = 전체. [상태 선택](#filter-status) | 조회, 초기화, [저장 뒤 이동](../../design/shared.md#afterCouponSaved)(저장한 상태) |
| `keyword` | 빈 값 | 조회, 초기화, 저장 뒤 이동(비움) |
| `page` | 1 | 페이지 번호, 조회, 초기화, 저장 뒤 이동(1) |

- `status` 값 = [Lifecycle](../README.md#lifecycle)의 쿠폰 상태
- 세 키는 주소에 둠. [D2](../questions.md#d2)

## Rules

| 규칙 | 상세 | 코드 |
| --- | --- | --- |
| 사용 기간 | [`YYYY-MM-DD ~ YYYY-MM-DD`](../../design/shared.md#formatDate) | `formatDate` |
| 할인 | 정액 = [숫자와 `원`](../../design/shared.md#formatNumber)<br>정률 = 숫자와 `%` | `formatDiscount` |
| 사용 현황 | `사용 수 / 총 발급 수량`. 숫자는 [천 단위 쉼표](../../design/shared.md#formatNumber)<br>총 발급 수량이 없으면 `제한 없음` | `formatUsage` |
| 작업 버튼 | 작업 버튼은 상태에 따라 다름<br>`active` = 일시 중지, `paused` = 재개, 나머지 = 없음 | `getStatusAction` |

## Reuse

이미 있는 부품을 쓰는 자리.

| 필요 | 쓰는 것 | 위치 |
| --- | --- | --- |
| 표, 페이지 | `ui/table`, `ui/pagination` | [Coupons table](#coupons-table) |
| 상태 칩 | `ui/chip` | [Coupons table](#coupons-table) |
| 조건 칸 | `ui/select`, `ui/text-field` | [Filter bar](#filter-bar) |
| 성공 글 | `ui/toast` | [Coupons table](#coupons-table) |

## Tree

```text [src/page/coupons/]
├── coupons-page.tsx          // 진입. 표 경계
├── filter-bar.tsx            // 조건 줄
└── coupons-table.tsx         // 표, 페이지, 작업
```

# Plan

구현 순서와 단계마다 검사 방법. 기다리는 것 = 그 단계가 기다리는 열린 질의.

| 단계 | 할 일 | 기다리는 것 | 검사 | 상태 |
| --- | --- | --- | --- | --- |
| 1 | 조건 줄 | — | `npx playwright test --project=integration --grep 'CPL-00'` | Ready |
| 2 | 쿠폰 표와 권한 | — | `npx playwright test --project=integration --grep 'CPL-01'` | Ready |
| 3 | 연동. 상태 변경 endpoint를 `npm run kubb:generate`로 생성 | — | `npx playwright test --project=integration --grep 'CPL-02'` | Waiting on BE |
| 4 | 검증. e2e | 2, 3 | `npx playwright test --project=e2e --grep 'CPL-03'` | Blocked |

막는 것 = 4단계 ← 2, 3단계.
열린 질의 [B4](../questions.md#b4), [R6](../questions.md#r6)은 가정이 있어 단계를 막지 않음 → [Questions](../questions.md)

### Follow-up

- 서버 기본 정렬. FE 코드 0줄. 구현 뒤 캡처로 대조
- 상태 변경 응답 모양. BE 확정 뒤 대조

# Check

## Scenarios

구현 전에 적는 완료 기준.
테스트 제목 = `[ID] 문장` 그대로.
ID 십의 자리 = Plan 단계 묶음. 00 = 1단계, 01 = 2단계, 02 = 3단계, 03 = 4단계

### 1.1 coupon-list.integration

`test/1-coupon-list/1.1-coupon-list.integration.spec.ts`

| ID | 구역 | 시나리오 | 태그 | 계층 |
| --- | --- | --- | --- | --- |
| <a id="test-cpl-001"></a>CPL-001 | [Filter bar](#filter-bar) | 조회를 누르면 선택한 상태와 검색어로 목록이 갱신된다 | high | integration |
| <a id="test-cpl-002"></a>CPL-002 | [Filter bar](#filter-bar) | 초기화를 누르면 조건이 기본값으로 돌아가고 목록이 갱신된다 | mid | integration |
| <a id="test-cpl-003"></a>CPL-003 | [Permissions](#permissions) | 운영자와 열람자에게는 쿠폰 등록 버튼이 표시되지 않는다 | mid | integration |
| <a id="test-cpl-004"></a>CPL-004 | [Permissions](#permissions) | 역할이 없으면 조건 줄이 표시되지 않는다 | mid<br>negative | integration |
| <a id="test-cpl-010"></a>CPL-010 | [Coupons table](#coupons-table) | 초안과 만료 쿠폰에는 작업 버튼이 표시되지 않는다 | mid | integration |
| <a id="test-cpl-011"></a>CPL-011 | [Loading, empty and errors](#loading-empty-and-errors) | 첫 조회 중에는 대기 행 8줄이 표시된다 | mid | integration |
| <a id="test-cpl-012"></a>CPL-012 | [Coupons table](#coupons-table) | 쿠폰이 없으면 안내와 초기화 버튼이 표시된다 | mid<br>negative | integration |
| <a id="test-cpl-013"></a>CPL-013 | [Permissions](#permissions) | 열람자에게는 작업 열이 표시되지 않는다 | high | integration |
| <a id="test-cpl-014"></a>CPL-014 | [Permissions](#permissions) | 역할이 없으면 표 자리에 권한 없음 안내가 표시되고 조회 요청이 없다 | high<br>negative | integration |
| <a id="test-cpl-015"></a>CPL-015 | [Coupons table](#coupons-table) | 지원하는 가장 좁은 폭에서도 열이 모두 표시된다 | low | integration |
| <a id="test-cpl-016"></a>CPL-016 | [Coupons table](#coupons-table) | 총 발급 수량이 없는 쿠폰은 사용 현황에 제한 없음이 표시된다 | mid | integration |
| <a id="test-cpl-017"></a>CPL-017 | [Errors](#errors) | 목록 조회가 403이면 표 자리에 권한 없음 안내가 표시된다 | mid<br>negative | integration |
| <a id="test-cpl-018"></a>CPL-018 | [Errors](#errors) | 목록 조회가 500이면 표 자리만 다시 시도가 표시된다 | mid<br>negative | integration |
| <a id="test-cpl-020"></a>CPL-020 | [Coupons table](#coupons-table) | 진행 중 쿠폰의 작업을 누르면 상태 칩이 일시 중지로 바뀐다 | high | integration |
| <a id="test-cpl-021"></a>CPL-021 | [Coupons table](#coupons-table) | 일시 중지 쿠폰의 작업을 누르면 상태 칩이 진행 중으로 바뀐다 | mid | integration |
| <a id="test-cpl-022"></a>CPL-022 | [Errors](#errors) | 상태 변경이 409면 목록을 다시 불러오고 그 행이 만료로 표시된다 | mid<br>negative | integration |
| <a id="test-cpl-023"></a>CPL-023 | [Errors](#errors) | 상태 변경이 403이면 행은 그대로 있고 권한 없음 안내가 표시된다 | mid<br>negative | integration |
| <a id="test-cpl-024"></a>CPL-024 | [Errors](#errors) | 상태 변경이 500이면 행은 그대로 있고 오류 안내가 표시된다 | mid<br>negative | integration |

### 1.2 coupon-list.e2e

`test/1-coupon-list/1.2-coupon-list.e2e.spec.ts`

| ID | 구역 | 시나리오 | 태그 | 계층 |
| --- | --- | --- | --- | --- |
| <a id="test-cpl-030"></a>CPL-030 | [Filter bar](#filter-bar) | 쿠폰 등록 버튼을 누르면 쿠폰 등록 화면으로 이동한다 | mid | e2e |

# Sources

<details open>
<summary>근거 자료 대조</summary>

| 항목 | 전달문 | Figma 12-08 | spec 12-01 | 캡처 12-03 | 결정 |
| --- | --- | --- | --- | --- | --- |
| 열 순서 | 12-01 = 코드, 이름, 할인, 기간, 상태, 사용 현황, 작업 | 상태, 코드, 쿠폰명, 할인, 사용 기간, 사용 현황, 작업 | — | — | Figma (배치) |
| 이름 열 머리 | 12-01 = 쿠폰 이름 | 쿠폰명 | `name` | — | Figma (문구) |
| 일시 중지 칩 색 | — | 주황 | — | — | Figma (색) |
| 행 간격 | — | 넓음 | — | — | 프로젝트 기본값 (안쪽 치수) |
| 상태 선택 기본값 | 12-08 = 진행 중 | 메모 = 진행 중 | — | — | 사용자 답 [Q1](../questions.md#q1) 전체가 먼저. 다시 묻는 중 [R6](../questions.md#r6) |
| 총 발급 수량 값 | — | `128 / 1,000` 꼴 | `quantity` 정수 필수 | `null` 1건 | 제한 없음. 답 대기 [B4](../questions.md#b4) |
| 상태 변경 endpoint | 12-01 = 있음. spec 준비 중 | 작업 버튼 | 없음 | — | mock. spec 대기 |

</details>

<details open>
<summary>읽은 근거 자료</summary>

- Figma 12-08 [쿠폰 목록](<../../../materials/10-01 쿠폰 목록.svg>), 대체 그림
- 전달문 [12-01](../../../materials/delivery-note-1201.md), [12-08](../../../materials/delivery-note-1208.md)
- spec [`openapi-coupons.yaml`](../../../materials/openapi-coupons.yaml) 12-01, 커밋 `b7c41d9e`
- 응답 캡처 [`capture-coupons.json`](../../../materials/capture-coupons.json) 12-03

</details>

<details open>
<summary>그림 다시 만들기</summary>

```sh
node script/blueprint/figma-capture.mjs img/coupon-list/figma-filter.png 20:100 20:112 20:114 20:116 20:118 +20:101
node script/blueprint/figma-capture.mjs img/coupon-list/figma-table.png 20:100 20:131 20:151 20:152 20:153 20:170
node script/blueprint/figma-capture.mjs img/coupon-list/question-b4.png 20:100 20:152 +20:131 +20:141
```

</details>
