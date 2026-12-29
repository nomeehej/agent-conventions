# 쿠폰 목록 화면 설계서

**문서 정보**

| 항목 | 내용 |
| --- | --- |
| 화면 | 쿠폰 목록 (coupon-list) |
| 경로 | `coupons` |
| 상태 | Design |
| 작성일 | 2026-12-02 |
| 개정일 | 2026-12-09. 이력은 [Revisions](#revisions) |
| 근거 자료 | Figma 12-08, spec 12-01, 응답 캡처 12-03, 전달문 12-01과 12-08 |

**목차**

- [Overview](#overview): 화면의 주요 기능과 화면 구성
- [Scope](#scope): 구현 범위, 제외 범위, 완료 기준
- [Plan](#plan): 구현 단계의 순서, 단계별 검사 명령, 현재 상태
  - [Follow-up](#follow-up): 구현 후 확인 사항
  - [Expected from BE](#expected-from-be): BE 확정 전에 FE가 제안한 내용
- [Questions](#questions): 답변이 필요한 질의와 답변 결과
  - [usage-no-limit](#usage-no-limit): 미결 질의. 총 발급 수량이 없는 쿠폰의 사용 현황
  - [status-default](#status-default): 미결 질의. 상태 선택의 기본값
  - [expired-in-list](#expired-in-list): 답변 완료 질의. 만료 쿠폰의 기본 목록 표시 여부
- [Screen](#screen): 화면에서 확인하는 사항
  - [Filter bar](#filter-bar): 조건 줄의 구성 요소와 동작
  - [Coupons table](#coupons-table): 쿠폰 표의 구성 요소와 동작
  - [Loading, empty and errors](#loading-empty-and-errors): 대기, 빈 값, 실패 시의 화면
  - [Permissions](#permissions): 역할별 표시 항목과 가능 동작, 권한 미보유 시의 화면
  - [Copy](#copy): 화면 문구의 원문. 오류 문구와 권한 문구는 제외
- [Structure](#structure): 코드로 구현하는 사항
  - [Reuse](#reuse): 기존 부품과 사용 위치
  - [Data and API](#data-and-api): 호출 endpoint, 요청 값, 응답 필드, mock
  - [Errors](#errors): 응답 코드별 반응과 화면 문구
  - [State](#state): 주소에 두는 상태 키
  - [Rules](#rules): 표기 및 계산 규칙과 해당 코드 이름
  - [Tree](#tree): 화면 폴더의 파일 구성
- [Check](#check): 구현 전에 정하는 완료 기준
  - [Scenarios](#scenarios): 테스트 파일별 시나리오
- [Reference](#reference): 설계의 근거 자료와 개정 이력
  - [Sources](#sources): 자료 간 불일치 항목과 채택 결과, 참조 자료, 그림 재생성 명령
  - [Revisions](#revisions): 개정 일자, 근거, 변경 내용

## Overview

**주요 기능**

- 상태와 검색어로 조회한 쿠폰을 표로 표시
- 진행 중인 쿠폰의 일시 중지, 일시 중지한 쿠폰의 재개
- 쿠폰 등록 화면으로 이동하는 버튼

**화면 구성**

| 번호 | 구역 | 내용 |
| --- | --- | --- |
| 1 | [Filter bar](#filter-bar) | 조건 줄. 상태, 검색어, 조회와 초기화, 쿠폰 등록 버튼 |
| 2 | [Coupons table](#coupons-table) | 쿠폰 표. 7열, 상태 칩, 페이지, 일시 중지와 재개 |

## Scope

**범위 및 완료 기준**

| 항목 | 내용 |
| --- | --- |
| 구현 범위 | [Overview](#overview)의 구역 전부 |
|  | `admin`과 `operator`의 일시 중지와 재개 |
| 제외 범위 | 쿠폰 상세, 쿠폰 수정, 쿠폰 삭제, 초안 쿠폰 시작 |
| 완료 기준 | [Scenarios](#scenarios)의 시나리오 전부 통과 |
|  | 디자이너 승인. Figma 12-08과 화면을 대조 |
|  | 상태 선택 기본값이 [status-default](#status-default)의 답변과 일치 |

## Plan

미결 질의는 모두 Fallback이 있어 질의로 차단되는 단계는 없습니다. 3단계는 BE의 상태 변경 endpoint 확정을 기다립니다.

**구현 단계**

| 단계 | 작업 | 선행 단계 | 상태 |
| --- | --- | --- | --- |
| 1 | 조건 줄 | - | Ready |
| 2 | 쿠폰 표와 권한 | - | Ready |
| 3 | 연동. 상태 변경 endpoint를 `npm run kubb:generate`로 생성 | - | Waiting on BE |
| 4 | 검증. e2e | 2, 3 | Blocked |

**단계별 검사 명령**

| 단계 | 검사 명령 |
| --- | --- |
| 1 | `npx playwright test --project=integration --grep 'CPL-00'` |
| 2 | `npx playwright test --project=integration --grep 'CPL-01'` |
| 3 | `npx playwright test --project=integration --grep 'CPL-02'` |
| 4 | `npx playwright test --project=e2e --grep 'CPL-03'` |

### Follow-up

**구현 후 확인 사항**

| 확인 항목 | 현재 상태 | 확인 시점 |
| --- | --- | --- |
| 서버 기본 정렬 | FE 코드 없이 서버에서 결정 | 2단계 구현 후. 응답 캡처와 대조 |
| 상태 변경 응답의 형식 | 응답 캡처와 대조 전 | BE 확정 후. 응답 캡처와 대조 |

### Expected from BE

상태 변경 endpoint가 spec에 없어 FE가 그 형식을 제안했습니다.

**상태 변경 endpoint 제안**

| 항목 | 내용 |
| --- | --- |
| Endpoint | `PATCH /api/coupons/{couponId}/status` |
| 용도 | 일시 중지, 재개 |
| 요청 본문 | `status` = `paused` 또는 `active` |
| 응답 | 200, 갱신한 쿠폰 |
| 오류 | 만료된 쿠폰은 409 `COUPON_EXPIRED` |
| Fallback | mock에 이 제안 적용 |

## Questions

### usage-no-limit

> 총 발급 수량이 없는 쿠폰의 사용 현황은 어떻게 표시합니까?

![Figma 12-08의 쿠폰 표 사용 현황 칸](img/coupon-list/question-usage-no-limit.png)

**질의 정보**

| 항목 | 내용 |
| --- | --- |
| 답변자 | BE |
| 상태 | Waiting on BE |
| Fallback | A |
| 차단 단계 | 없음 |
| 영향 범위 | [Coupons table](#coupons-table) 3번 사용 현황 |
|  | [Copy](#copy)의 사용 현황 문구 |
|  | [Rules](#rules)의 사용 현황 |
|  | [Data and API](#data-and-api)의 mock 사례 "총 발급 수량 없음" |
|  | [Scenarios](#scenarios) CPL-016 |
| 현재 값 | `quantity`. 응답 캡처에서 `VIP-LEGACY` 행의 값이 `null` |
| 추천 사유 | 응답에 `null`인 쿠폰 존재. 서버 수정 없이 표시 가능 |
| 근거 | 응답 캡처 `capture-coupons.json` 2026-12-03 |
|  | spec `openapi-coupons.yaml` 12-01의 `Coupon` |

**선택지**

| 선택지 | 답변 | FE 변경 사항 |
| --- | --- | --- |
| A (추천) | 총 발급 수량이 없음 = 제한 없는 쿠폰 | `사용 수 / 제한 없음`으로 표시 |
| B | 총 발급 수량이 없음 = 서버 오류. BE가 값을 채워 전송 | 없음. spec의 정수 유지 |

### status-default

> 상태 선택의 기본값을 진행 중으로 변경합니까?

**질의 정보**

| 항목 | 내용 |
| --- | --- |
| 답변자 | 사용자 |
| 상태 | User decides |
| Fallback | A |
| 차단 단계 | 없음 |
| 영향 범위 | [Filter bar](#filter-bar) 1번 상태 선택 |
|  | [State](#state)의 `status` 기본값 |
| 현재 값 | 본문의 기본값은 전체 |
| 추천 사유 | 사용자 답변 우선. 변경 근거는 Figma 메모뿐 |
| 근거 | 기존 답변 [expired-in-list](#expired-in-list) |
|  | Figma 12-08 메모 20:119 |
|  | [Revisions](#revisions) 2026-12-09 |

**선택지**

| 선택지 | 답변 | FE 변경 사항 |
| --- | --- | --- |
| A (추천) | 12-04 답변대로 전체 유지 | 없음 |
| B | Figma 12-08 메모의 진행 중 | 기본값 1건 |

### expired-in-list

> 만료된 쿠폰을 기본 목록에 표시합니까?

**질의 정보**

| 항목 | 내용 |
| --- | --- |
| 답변자 | 기획 |
| 상태 | As recommended 2026-12-04 |
| 답변 | 포함. 상태 선택 기본값 = 전체 |
| 영향 범위 | [Filter bar](#filter-bar) 1번 상태 선택 |

## Screen

### Filter bar

조건은 입력하는 동안에는 반영되지 않고, 조회 버튼을 누를 때 주소와 목록에 반영됩니다.

![Figma 12-08의 조건 줄](img/coupon-list/figma-filter.png)

**조건 줄 구성 요소**

| 번호 | 구성 요소 | 규칙 | Figma |
| --- | --- | --- | --- |
| 1 | 상태 선택 | 전체, 초안, 진행 중, 일시 중지, 만료 | 20:112 |
|  |  | 기본값 = 전체. Fallback [status-default](#status-default) | 20:119 메모 |
|  |  | 기존 답변 = [expired-in-list](#expired-in-list) |  |
| 2 | 검색어 | 쿠폰 코드나 이름의 일부 | 20:114 |
|  |  | 빈 칸 = 조건 없음 |  |
|  |  | 화면 검증 없음 |  |
| 3 | 조회 | 주소에 반영 → 목록 조회, 1페이지 | 20:116 |
|  | 초기화 | 기본 조건으로 복원 |  |
| 4 | 쿠폰 등록 | 누르면 등록 화면으로 이동 | 20:118 |
|  |  | [project.md Navigation](project.md#navigation) `goToCouponForm` |  |
|  |  | `admin` 전용. [Permissions](#permissions) |  |

**조건 반영 흐름**

```mermaid
flowchart LR
	input["입력 중"] -- 조회 --> query["주소 조건"] --> fetch["표 조회"]
	input -- 초기화 --> reset["기본 조건"] --> fetch
```

### Coupons table

![Figma 12-08의 쿠폰 표](img/coupon-list/figma-table.png)

**쿠폰 표 구성 요소**

| 번호 | 구성 요소 | 규칙 | Figma |
| --- | --- | --- | --- |
| 1 | 열 머리 | 7열 = 상태, 쿠폰 코드, 쿠폰명, 할인, 사용 기간, 사용 현황, 작업 | 20:131 |
|  |  | `viewer`는 작업 열 없이 6열 |  |
|  |  | 지원 폭 전체에서 모든 열 표시. [project.md Constraints](project.md#constraints) |  |
| 2 | 상태 칩 | 초안 = 회색 테두리 | 20:151 |
|  |  | 진행 중 = 파랑 |  |
|  |  | 일시 중지 = 주황 | 20:154 |
|  |  | 만료 = 회색 |  |
| 3 | 사용 현황 | `사용 수 / 총 발급 수량` | 20:152 |
|  |  | 총 발급 수량이 없으면 `사용 수 / 제한 없음`. Fallback [usage-no-limit](#usage-no-limit) |  |
| 4 | 작업 | 작업 버튼은 상태별로 구분 | 20:153 |
|  |  | 진행 중 = 일시 중지, 일시 중지 = 재개 |  |
|  |  | 초안과 만료 = 버튼 없음 |  |
|  |  | 누르면 확인 창 없이 즉시 요청 |  |
| 5 | 페이지 | 총 건수 문구 | 20:170 |
|  |  | 번호를 누르면 주소 `page`에 반영 |  |

**쿠폰 표 호출 API**

| API | 훅 | 용도 |
| --- | --- | --- |
| `GET /api/coupons` | `useGetCoupons` | 행, 총 건수. 실패는 표 경계에서 처리 |
| `PATCH /api/coupons/{couponId}/status` | `usePatchCouponStatus` | 일시 중지, 재개 |
|  |  | spec 없음. FE 제안 = [Expected from BE](#expected-from-be) |

**작업 버튼 처리 흐름**

```mermaid
flowchart LR
	button["작업 버튼"] --> request["상태 변경 요청"]
	request -- 성공 --> chip["행 칩 갱신"]
	request -- 409 --> refetch["목록 다시 조회"] --> expired["행 만료 표시"]
```

### Loading, empty and errors

오류 경계는 쿠폰 표에만 두므로 쿠폰 조회가 실패해도 조건 줄은 유지됩니다.

**상태별 화면**

| 구역 | 상태 | 화면 | 검사 |
| --- | --- | --- | --- |
| [Coupons table](#coupons-table) | 대기 | 대기 행 8줄 | CPL-011 |
| [Coupons table](#coupons-table) | 빈 값 | 안내와 초기화 버튼 | CPL-012 |
| [Coupons table](#coupons-table) | 실패 | 표 자리만 다시 시도. 코드별 반응은 [Errors](#errors) | - |

### Permissions

**관련 정의**

- 역할의 정의: [project.md Roles](project.md#roles)

**역할별 화면**

| 역할 | 표시 항목 | 가능 동작 |
| --- | --- | --- |
| `admin` | 쿠폰 표 7열, 쿠폰 등록 버튼 | 조회, 등록 이동, 일시 중지, 재개 |
| `operator` | 쿠폰 표 7열 | 조회, 일시 중지, 재개 |
| `viewer` | 쿠폰 표 6열. 작업 열 없음 | 조회 |

**권한 미보유 시 화면**

| 구역 | 대상 | 화면 | 화면 문구 |
| --- | --- | --- | --- |
| [Coupons table](#coupons-table) | 역할 없음 | 표 자리에 안내. 조회 호출 없음 | 쿠폰을 볼 권한이 없습니다. |
| [Coupons table](#coupons-table) | `viewer` | 작업 열 숨김 | - |
| [Filter bar](#filter-bar) | `operator`, `viewer` | 쿠폰 등록 버튼 숨김 | - |
| [Filter bar](#filter-bar) | 역할 없음 | 숨김 | - |

### Copy

**화면 문구**

| 구역 | 위치 | 문구 |
| --- | --- | --- |
| [Filter bar](#filter-bar) | 검색어 칸 안내 | 코드 또는 이름 |
| [Coupons table](#coupons-table) | 총 건수 | 총 {total}건 |
| [Coupons table](#coupons-table) | 총 발급 수량이 없는 사용 현황 | {사용 수} / 제한 없음 |
| [Coupons table](#coupons-table) | 빈 목록 | 조건에 맞는 쿠폰이 없습니다. |
| [Coupons table](#coupons-table) | 일시 중지 성공 | 쿠폰을 일시 중지했습니다. |
| [Coupons table](#coupons-table) | 재개 성공 | 쿠폰을 다시 시작했습니다. |

## Structure

### Reuse

**재사용 부품**

| 필요 항목 | 사용 부품 | 사용 위치 |
| --- | --- | --- |
| 표, 페이지 | `ui/table`, `ui/pagination` | [Coupons table](#coupons-table) |
| 상태 칩 | `ui/chip` | [Coupons table](#coupons-table) |
| 조건 칸 | `ui/select`, `ui/text-field` | [Filter bar](#filter-bar) |
| 성공 문구 | `ui/toast` | [Coupons table](#coupons-table) |

### Data and API

**호출 endpoint**

| Endpoint | 호출 위치 | 요청 값 |
| --- | --- | --- |
| `GET /api/coupons` | 표 | `status` ← 주소 |
|  |  | `keyword` ← 주소 |
|  |  | `page` ← 주소. spec 필수 |
|  |  | `size` = 20 고정 |
| `PATCH /api/coupons/{couponId}/status` | 작업 버튼 | 본문 `status` ← 누른 작업 (`paused`, `active`) |
|  |  | spec 없음. FE 제안 = [Expected from BE](#expected-from-be) |

**응답 필드**

| 필드 | 형식 | 확인 |
| --- | --- | --- |
| `startDate`, `endDate` | `2026-12-01` | 캡처 `capture-coupons.json` 2026-12-03 |
| `status` | `draft`, `active`, `paused`, `expired` | 캡처 `capture-coupons.json` 2026-12-03 |
|  |  | 4값 전부 |
| `usedCount` | 정수 | 캡처 `capture-coupons.json` 2026-12-03 |
| `quantity` | 정수. `null` 1건 | 캡처 `capture-coupons.json` 2026-12-03 |
|  |  | spec은 정수 필수 → [usage-no-limit](#usage-no-limit) |
| 상태 변경 응답 | `Coupon` | 캡처 대조 전. FE 제안. [Follow-up](#follow-up) |

**mock 응답**

| API | 응답 | 파일 |
| --- | --- | --- |
| `/api/coupons` | BE 전 = Kubb 생성기 기반, 여러 상태를 포함한 20건 | `mock-coupons.ts` |
| `/api/coupons/{couponId}/status` | FE 제안 기반의 200과 갱신한 쿠폰 | `mock-coupon-status.ts` |

**mock 사례**

| 사례 | API | 변경 값 | 검사 |
| --- | --- | --- | --- |
| 쿠폰 없음 | `/api/coupons` | `items` = `[]` | CPL-012 |
| 총 발급 수량 없음 | `/api/coupons` | `items[0].quantity` = `null` | CPL-016 |
| 조회 403 | `/api/coupons` | 403 | CPL-017 |
| 조회 500 | `/api/coupons` | 500 | CPL-018 |
| 중지 중 만료 | `/api/coupons/{couponId}/status` | 409 `COUPON_EXPIRED` | CPL-022 |
| 중지 403 | `/api/coupons/{couponId}/status` | 403 | CPL-023 |
| 중지 500 | `/api/coupons/{couponId}/status` | 500 | CPL-024 |

### Errors

**공통 오류**

| 오류 | 반응과 화면 문구의 정의 |
| --- | --- |
| 401 | [project.md Errors](project.md#errors) `handleUnauthorized` |
| 네트워크 오류 | [project.md Errors](project.md#errors) `copy_network_error_text` |

**`GET /api/coupons` 오류**

| 코드 | 반응 | 화면 문구 | 검사 |
| --- | --- | --- | --- |
| 403 | 표 자리에 권한 없음 안내 | [Permissions](#permissions)의 권한 미보유 시 화면 문구 | CPL-017 |
| 5xx | 표 자리만 다시 시도. 조건 줄은 유지 | 쿠폰을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요. | CPL-018 |

**`PATCH /api/coupons/{couponId}/status` 오류**

| 코드 | 반응 | 화면 문구 | 검사 |
| --- | --- | --- | --- |
| 403 | 행 유지. 오류 안내 | 상태를 바꿀 권한이 없습니다. | CPL-023 |
| 409 `COUPON_EXPIRED` (FE 제안) | 목록 재조회. 해당 행이 서버 상태인 만료로 변경 | 이미 만료된 쿠폰입니다. 목록을 새로 불러왔습니다. | CPL-022 |
| 5xx | 행 유지. 오류 안내 | 상태를 바꾸지 못했습니다. 잠시 뒤 다시 시도해 주세요. | CPL-024 |

### State

**관련 정의**

- 상태 키를 주소에 두는 결정: [project.md list-state-in-url](project.md#list-state-in-url)
- `status`의 값: [project.md Lifecycle](project.md#lifecycle)의 쿠폰 상태
- 저장 후 이동: [project.md Navigation](project.md#navigation) `afterCouponSaved`

**주소 상태 키**

| 키 | 기본값 | 변경 동작 |
| --- | --- | --- |
| `status` | 없음 = 전체 | 조회, 초기화, 저장 후 이동(저장한 상태) |
| `keyword` | 빈 값 | 조회, 초기화, 저장 후 이동(비움) |
| `page` | 1 | 페이지 번호, 조회, 초기화, 저장 후 이동(1) |

### Rules

**표기 및 계산 규칙**

| 규칙 | 내용 | 코드 |
| --- | --- | --- |
| 사용 기간 | `YYYY-MM-DD ~ YYYY-MM-DD`. [project.md Format](project.md#format) `formatDate` | `formatDate` |
| 할인 | 정액 = 숫자와 `원`. [project.md Format](project.md#format) `formatNumber` | `formatDiscount` |
|  | 정률 = 숫자와 `%` |  |
| 사용 현황 | `사용 수 / 총 발급 수량` | `formatUsage` |
|  | 숫자는 천 단위 쉼표. [project.md Format](project.md#format) `formatNumber` |  |
|  | 총 발급 수량이 없으면 `제한 없음`. Fallback [usage-no-limit](#usage-no-limit) |  |
| 작업 버튼 | 작업 버튼은 상태별로 구분 | `getStatusAction` |
|  | `active` = 일시 중지, `paused` = 재개, 나머지 = 없음 |  |

### Tree

**파일 구성**

```text
src/page/coupons/
├── coupons-page.tsx          # 진입. 표 경계
├── filter-bar.tsx            # 조건 줄
└── coupons-table.tsx         # 표, 페이지, 작업
```

## Check

### Scenarios

**`test/1-coupon-list/1.1-coupon-list.integration.spec.ts` 시나리오**

| ID | 구역 | 태그 | 시나리오 |
| --- | --- | --- | --- |
| CPL-001 | [Filter bar](#filter-bar) | high | 조회를 누르면 선택한 상태와 검색어로 목록이 갱신됩니다 |
| CPL-002 | [Filter bar](#filter-bar) | mid | 초기화를 누르면 조건이 기본값으로 돌아가고 목록이 갱신됩니다 |
| CPL-003 | [Permissions](#permissions) | mid | 운영자와 열람자에게는 쿠폰 등록 버튼이 표시되지 않습니다 |
| CPL-004 | [Permissions](#permissions) | mid, negative | 역할이 없으면 조건 줄이 표시되지 않습니다 |
| CPL-010 | [Coupons table](#coupons-table) | mid | 초안과 만료 쿠폰에는 작업 버튼이 표시되지 않습니다 |
| CPL-011 | [Coupons table](#coupons-table) | mid | 첫 조회 중에는 대기 행 8줄이 표시됩니다 |
| CPL-012 | [Coupons table](#coupons-table) | mid, negative | 쿠폰이 없으면 안내와 초기화 버튼이 표시됩니다 |
| CPL-013 | [Permissions](#permissions) | high | 열람자에게는 작업 열이 표시되지 않습니다 |
| CPL-014 | [Permissions](#permissions) | high, negative | 역할이 없으면 표 자리에 권한 없음 안내가 표시되고 조회 요청이 없습니다 |
| CPL-015 | [Coupons table](#coupons-table) | low | 지원하는 가장 좁은 폭에서도 열이 모두 표시됩니다 |
| CPL-016 | [Coupons table](#coupons-table) | mid | 총 발급 수량이 없는 쿠폰은 사용 현황에 제한 없음이 표시됩니다 |
| CPL-017 | [Errors](#errors) | mid, negative | 목록 조회가 403이면 표 자리에 권한 없음 안내가 표시됩니다 |
| CPL-018 | [Errors](#errors) | mid, negative | 목록 조회가 500이면 표 자리만 다시 시도가 표시됩니다 |
| CPL-020 | [Coupons table](#coupons-table) | high | 진행 중 쿠폰의 작업을 누르면 상태 칩이 일시 중지로 바뀝니다 |
| CPL-021 | [Coupons table](#coupons-table) | mid | 일시 중지 쿠폰의 작업을 누르면 상태 칩이 진행 중으로 바뀝니다 |
| CPL-022 | [Errors](#errors) | mid, negative | 상태 변경이 409면 목록을 다시 불러오고 그 행이 만료로 표시됩니다 |
| CPL-023 | [Errors](#errors) | mid, negative | 상태 변경이 403이면 행은 그대로 있고 권한 없음 안내가 표시됩니다 |
| CPL-024 | [Errors](#errors) | mid, negative | 상태 변경이 500이면 행은 그대로 있고 오류 안내가 표시됩니다 |

**`test/1-coupon-list/1.2-coupon-list.e2e.spec.ts` 시나리오**

| ID | 구역 | 태그 | 시나리오 |
| --- | --- | --- | --- |
| CPL-030 | [Filter bar](#filter-bar) | mid | 쿠폰 등록 버튼을 누르면 쿠폰 등록 화면으로 이동합니다 |

## Reference

### Sources

**관련 정의**

- 자료별 기준 범위: [project.md Materials](project.md#materials)

**근거 자료 대조**

| 항목 | 자료 | 값 | 채택 |
| --- | --- | --- | --- |
| 열 순서 | 전달문 12-01 | 코드, 이름, 할인, 기간, 상태, 사용 현황, 작업 | Figma (배치) |
|  | Figma 12-08 | 상태, 코드, 쿠폰명, 할인, 사용 기간, 사용 현황, 작업 |  |
| 이름 열 머리 | 전달문 12-01 | 쿠폰 이름 | Figma (문구) |
|  | Figma 12-08 | 쿠폰명 |  |
|  | spec 12-01 | `name` |  |
| 일시 중지 칩 색 | Figma 12-08 | 주황 | Figma (색) |
| 행 간격 | Figma 12-08 | 넓음 | 프로젝트 기본값 (안쪽 치수) |
| 상태 선택 기본값 | 전달문 12-08 | 진행 중 | 사용자 답변인 전체 우선 |
|  | Figma 12-08 | 메모 = 진행 중 | 답변 = [expired-in-list](#expired-in-list) |
|  |  |  | 질의 = [status-default](#status-default) |
| 총 발급 수량 값 | Figma 12-08 | `128 / 1,000` 형식 | 질의 = [usage-no-limit](#usage-no-limit) |
|  | spec 12-01 | `quantity` 정수 필수 |  |
|  | 응답 캡처 12-03 | `null` 1건 |  |
| 상태 변경 endpoint | 전달문 12-01 | 있음. spec 준비 중 | FE 제안과 mock |
|  | Figma 12-08 | 작업 버튼 | [Expected from BE](#expected-from-be) |
|  | spec 12-01 | 없음 |  |

**참조 자료**

| 자료 | 버전 | 파일 |
| --- | --- | --- |
| Figma 12-08 | 2026-12-08 | [10-01 쿠폰 목록.svg](<../../materials/10-01 쿠폰 목록.svg>) (대체 그림) |
| 전달문 12-01 | 2026-12-01 | [delivery-note-1201.md](../../materials/delivery-note-1201.md) |
| 전달문 12-08 | 2026-12-08 | [delivery-note-1208.md](../../materials/delivery-note-1208.md). 내용은 Figma 12-08 수정 4건 |
| spec | 2026-12-01, 커밋 `b7c41d9e` | [openapi-coupons.yaml](../../materials/openapi-coupons.yaml) |
| 응답 캡처 | 2026-12-03 | [capture-coupons.json](../../materials/capture-coupons.json) |

**그림 재생성 명령**

```bash
node script/blueprint/figma-capture.mjs img/coupon-list/figma-filter.png 20:100 20:112 20:114 20:116 20:118 +20:101
node script/blueprint/figma-capture.mjs img/coupon-list/figma-table.png 20:100 20:131 20:151 20:152 20:153 20:170
node script/blueprint/figma-capture.mjs img/coupon-list/question-usage-no-limit.png 20:100 20:152 +20:131 +20:141
```

### Revisions

**개정 이력**

| 일자 | 근거 | 항목 | 변경 내용 | 처리 |
| --- | --- | --- | --- | --- |
| 2026-12-09 | Figma 12-08, 전달문 12-08 | 일시 중지 상태 칩 색 | 회색 → 주황 | 반영. [Coupons table](#coupons-table) 상태 칩 |
|  |  | 표 행 간격 | 좁음 → 넓음 | 제외. 프로젝트 기본값 유지 |
|  |  | 상태 선택 기본값 | 전체 → 진행 중 | 질의 등록. [status-default](#status-default) |
| 2026-12-04 | 기획 답변 | 만료 쿠폰 기본 목록 표시 | 미결 → 포함 | 반영. [Filter bar](#filter-bar) 상태 선택 |
| 2026-12-03 | 응답 캡처 12-03 | 총 발급 수량 값 | `null` 1건 확인 | 질의 등록. [usage-no-limit](#usage-no-limit) |
| 2026-12-02 | 전달문 12-01, spec 12-01 | 문서 | - | 최초 작성 |
