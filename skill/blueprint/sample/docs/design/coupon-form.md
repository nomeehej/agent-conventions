# 쿠폰 등록 화면 설계서

**문서 정보**

| 항목 | 내용 |
| --- | --- |
| 화면 | 쿠폰 등록 (coupon-form) |
| 경로 | `coupons/new` |
| 상태 | Design |
| 작성일 | 2026-12-02 |
| 개정일 | 2026-12-09. 이력은 [Revisions](#revisions) |
| 근거 자료 | Figma 12-08, spec 12-01, 응답 캡처 12-03, 전달문 12-01과 12-08 |

**목차**

- [Overview](#overview): 화면의 주요 기능과 화면 구성
- [Scope](#scope): 구현 범위, 제외 범위, 완료 기준
- [Plan](#plan): 구현 단계의 순서, 단계별 검사 명령, 현재 상태
  - [Follow-up](#follow-up): 구현 후 확인 사항
- [Questions](#questions): 답변이 필요한 질의와 결정 결과
  - [percent-max](#percent-max): 미결 질의. 정률 할인의 상한
  - [code-uppercase](#code-uppercase): 개발 결정. 소문자로 입력한 쿠폰 코드의 처리
  - [type-change-clears-value](#type-change-clears-value): 개발 결정. 할인 방식 변경 시 할인 값의 처리
- [Screen](#screen): 화면에서 확인하는 사항
  - [Coupon fields](#coupon-fields): 입력 구역의 구성 요소와 동작
  - [Form actions](#form-actions): 버튼 줄의 구성 요소와 동작
  - [Loading, empty and errors](#loading-empty-and-errors): 대기, 빈 값, 실패 시의 화면
  - [Permissions](#permissions): 역할별 표시 항목과 가능 동작, 권한 미보유 시의 화면
  - [Validation](#validation): 입력 칸별 검증 규칙, 검증 시점, 오류 문구
  - [Responsive](#responsive): 폭별 입력 칸 배치
  - [Copy](#copy): 화면 문구의 원문. 오류 문구, 검증 문구, 권한 문구는 제외
- [Structure](#structure): 코드로 구현하는 사항
  - [Reuse](#reuse): 기존 부품과 사용 위치
  - [Data and API](#data-and-api): 호출 endpoint, 요청 값, 응답 필드, mock
  - [Errors](#errors): 응답 코드별 반응과 화면 문구
  - [State](#state): 폼 상태 키
  - [Rules](#rules): 표기 및 동작 규칙과 해당 코드 이름
  - [Tree](#tree): 화면 폴더의 파일 구성
- [Check](#check): 구현 전에 정하는 완료 기준
  - [Scenarios](#scenarios): 테스트 파일별 시나리오
- [Reference](#reference): 설계의 근거 자료와 개정 이력
  - [Sources](#sources): 자료 간 불일치 항목과 채택 결과, 참조 자료, 그림 재생성 명령
  - [Revisions](#revisions): 개정 일자, 근거, 변경 내용

## Overview

**주요 기능**

- 쿠폰 1건의 입력 폼
- 초안 저장과 등록의 두 버튼
- `admin` 전용 접근
- 저장 성공 시 쿠폰 목록으로 이동

**화면 구성**

| 번호 | 구역 | 내용 |
| --- | --- | --- |
| 1 | [Coupon fields](#coupon-fields) | 입력 구역. 입력 칸 6개, 할인 방식에 따른 할인 값 단위 |
| 2 | [Form actions](#form-actions) | 버튼 줄. 취소, 초안 저장, 등록 |

## Scope

**범위 및 완료 기준**

| 항목 | 내용 |
| --- | --- |
| 구현 범위 | [Overview](#overview)의 구역 전부. 화면 위에서 아래 순서 |
|  | `admin` 전용 |
| 제외 범위 | 쿠폰 수정, 초안 쿠폰 시작, 등록 전 미리보기 |
| 완료 기준 | [Scenarios](#scenarios)의 시나리오 전부 통과 |
|  | 디자이너 승인. Figma 12-08과 화면을 1280px에서 나란히 대조 |
|  | 좁은 폭의 배치가 [Responsive](#responsive)의 표와 일치 |
|  | 정률 상한이 [percent-max](#percent-max)의 답변과 일치 |

## Plan

미결 질의 [percent-max](#percent-max)는 Fallback이 있어 질의로 차단되는 단계는 없습니다.

**구현 단계**

| 단계 | 작업 | 선행 단계 | 상태 |
| --- | --- | --- | --- |
| 1 | 입력 칸, 버튼, 권한 | - | Ready |
| 2 | 입력 칸 검증 규칙 | - | Ready |
| 3 | 제출 오류 | - | Ready |
| 4 | 검증. e2e | 2, 3 | Blocked |

**단계별 검사 명령**

| 단계 | 검사 명령 |
| --- | --- |
| 1 | `npx playwright test --project=integration --grep 'CPF-00'` |
| 2 | `npx playwright test --project=integration --grep 'CPF-01'` |
| 3 | `npx playwright test --project=integration --grep 'CPF-02'` |
| 4 | `npx playwright test --project=e2e --grep 'CPF-03'` |

### Follow-up

**구현 후 확인 사항**

| 확인 항목 | 현재 상태 | 확인 시점 |
| --- | --- | --- |
| 저장 응답의 형식 | 응답 캡처와 대조 전. 저장 응답 캡처 없음 | BE 환경 연결 후. 응답 캡처와 대조 |

## Questions

### percent-max

> 정률 할인의 상한은 몇 퍼센트입니까?

**질의 정보**

| 항목 | 내용 |
| --- | --- |
| 답변자 | 기획 |
| 상태 | Waiting on plan |
| Fallback | A |
| 차단 단계 | 없음 |
| 영향 범위 | [Validation](#validation)의 정률 할인 값 상한 |
|  | [Coupon fields](#coupon-fields) 4번 할인 값 |
|  | [Data and API](#data-and-api)의 `discountValue` |
|  | [project.md Materials](project.md#materials)의 정률 할인 상한 |
|  | [Scenarios](#scenarios) CPF-015 |
| 현재 값 | 상한 90. 선택지 A 기준의 설계 |
| 추천 사유 | 두 근거 자료의 값 불일치. 입력 규칙의 기준 = spec. [project.md Materials](project.md#materials) |
| 근거 | 전달문 12-01 등록 |
|  | spec `openapi-coupons.yaml` 12-01의 `discountValue` 설명 |

**선택지**

| 선택지 | 답변 | FE 변경 사항 |
| --- | --- | --- |
| A (추천) | 90%. spec의 `discountValue` 설명 | 상한 값 1건 |
| B | 100%. 전달문 12-01의 값. spec 변경은 BE에 요청 | 상한 값 1건. BE 요청 1건 |

### code-uppercase

> 소문자로 입력한 쿠폰 코드는 어떻게 처리합니까?

**질의 정보**

| 항목 | 내용 |
| --- | --- |
| 답변자 | 개발 |
| 상태 | Dev decision 2026-12-03 |
| 답변 | 입력 중 대문자로 변환하여 표시. 소문자의 오류 거절 없음 |
|  | 형식 오류는 그 밖의 글자에만 적용 |
| 결정 사유 | 소문자를 오류로 거절하는 대안 기각 |
| 영향 범위 | [Coupon fields](#coupon-fields) 1번 쿠폰 코드 |
|  | [Rules](#rules)의 코드 변환 |

### type-change-clears-value

> 할인 방식을 바꿀 때 입력해 둔 할인 값은 어떻게 처리합니까?

**질의 정보**

| 항목 | 내용 |
| --- | --- |
| 답변자 | 개발 |
| 상태 | Dev decision 2026-12-09 |
| 답변 | 입력해 둔 할인 값을 빈 값으로 변경 |
| 결정 사유 | 정액과 정률의 입력 범위가 달라 이전 값이 오류가 되는 문제. 값 유지 대안 기각 |
| 영향 범위 | [Coupon fields](#coupon-fields) 4번 할인 값 |
|  | [State](#state)의 `discountType` |

## Screen

### Coupon fields

![Figma 12-08의 입력 칸](img/coupon-form/figma-fields.png)

**입력 구역 구성 요소**

| 번호 | 구성 요소 | 규칙 | Figma |
| --- | --- | --- | --- |
| 1 | 쿠폰 코드 | 입력 중 소문자를 대문자로 변환. [code-uppercase](#code-uppercase) | 30:111 |
|  |  | 검증 = [Validation](#validation) |  |
| 2 | 쿠폰 이름 | 한 줄 입력 | 30:112 |
|  |  | 목록의 `쿠폰명` 열에 표시 |  |
| 3 | 할인 방식 | 정액, 정률 중 하나 | 30:113 |
|  |  | 기본값 = 정액 |  |
|  |  | 정액과 정률의 차이 = 할인 값의 단위뿐 |  |
| 4 | 할인 값 | 단위 = 정액 `원`, 정률 `%` | 30:114 |
|  |  | 할인 방식을 바꾸면 빈 값. [type-change-clears-value](#type-change-clears-value) |  |
| 5 | 사용 기간 | 시작일, 종료일의 두 칸 | 30:115 |
|  |  | 표기 = [project.md Format](project.md#format) `formatDate` |  |
| 6 | 총 발급 수량 | 정수. 단위 `개` | 30:116 |
|  |  | 표기 = [project.md Format](project.md#format) `formatNumber` |  |

### Form actions

![Figma 12-08의 버튼 줄](img/coupon-form/figma-actions.png)

**버튼 줄 구성 요소**

| 번호 | 구성 요소 | 규칙 | Figma |
| --- | --- | --- | --- |
| 1 | 취소 | 누르면 목록으로 복귀. [project.md Navigation](project.md#navigation) `backToCouponList` | 30:121 |
|  |  | 입력값 폐기 |  |
| 2 | 초안 저장 | 누르면 검증 통과 시 `status` = `draft`로 요청 | 30:122 |
| 3 | 등록 | 누르면 검증 통과 시 `status` = `active`로 요청 | 30:123 |
|  |  | 초안 저장과의 차이 = 요청의 `status` 값뿐 |  |

**버튼 줄 호출 API**

| API | 훅 | 용도 |
| --- | --- | --- |
| `POST /api/coupons` | `usePostCoupon` | 초안 저장, 등록 |
|  |  | 성공 시 [project.md Navigation](project.md#navigation) `afterCouponSaved` |

**저장 처리 흐름**

```mermaid
flowchart LR
	input["입력 중"] -- 제출 --> validate["검증"] --> save["저장 요청"] --> list["목록 이동"]
```

### Loading, empty and errors

이 화면에는 제출 중과 실패 상태만 있고 입력 칸에는 빈 값 상태가 없습니다.

**상태별 화면**

| 구역 | 상태 | 화면 | 검사 |
| --- | --- | --- | --- |
| [Form actions](#form-actions) | 대기 | 제출 중 두 저장 버튼 비활성 | CPF-007 |
| [Form actions](#form-actions) | 실패 | 입력값 유지. 코드별 반응은 [Errors](#errors) | - |

### Permissions

**관련 정의**

- 역할의 정의: [project.md Roles](project.md#roles)

**역할별 화면**

| 역할 | 표시 항목 | 가능 동작 |
| --- | --- | --- |
| `admin` | 등록 폼 | 입력, 초안 저장, 등록 |
| `operator`, `viewer` | 폼 없음 | 목록으로 복귀 |

**권한 미보유 시 화면**

| 구역 | 대상 | 화면 | 화면 문구 |
| --- | --- | --- | --- |
| [Coupon fields](#coupon-fields) | `operator`, `viewer`, 역할 없음 | 폼 자리에 안내와 목록 링크. 입력 칸 없음 | 쿠폰을 등록할 권한이 없습니다. |
| [Form actions](#form-actions) | `operator`, `viewer`, 역할 없음 | 숨김 | - |

### Validation

서버의 400과 409 응답은 화면 검증과 별도로 [Errors](#errors)에서 처리합니다.

**입력 칸 검증 규칙**

| 입력 칸 | 규칙 | 검증 시점 | 오류 문구 | 검사 |
| --- | --- | --- | --- | --- |
| 쿠폰 코드 | 필수 | 제출 | 쿠폰 코드를 입력해 주세요. | CPF-010 |
| 쿠폰 코드 | 영문 대문자, 숫자, 하이픈 4~20자 | 포커스 이탈 | 쿠폰 코드는 영문 대문자, 숫자, 하이픈으로 4자에서 20자까지 입력할 수 있습니다. | CPF-011 |
| 쿠폰 이름 | 필수 | 제출 | 쿠폰 이름을 입력해 주세요. | CPF-012 |
| 쿠폰 이름 | 40자 이하 | 입력 중 | 쿠폰 이름은 40자까지 입력할 수 있습니다. | CPF-013 |
| 할인 값 | 정액이면 100원 단위로 100 이상 1,000,000 이하 | 포커스 이탈 | 정액은 100원 단위로 100원에서 1,000,000원까지 입력할 수 있습니다. | CPF-014 |
| 할인 값 | 정률이면 1 이상 90 이하 정수. Fallback [percent-max](#percent-max) | 포커스 이탈 | 정률은 1%에서 90%까지 입력할 수 있습니다. | CPF-015 |
| 사용 기간 | 시작일이 종료일 이전이거나 같은 날 | 포커스 이탈 | 시작일은 종료일보다 늦을 수 없습니다. | CPF-016 |
| 총 발급 수량 | 1 이상 100,000 이하 정수 | 포커스 이탈 | 총 발급 수량은 1개에서 100,000개까지 입력할 수 있습니다. | CPF-017 |

### Responsive

1280px 미만에서는 입력 칸의 배치만 바뀌고 내용은 같습니다.

**관련 정의**

- 지원 폭: [project.md Constraints](project.md#constraints)

**폭별 배치**

| 폭 | 구역 | 배치 |
| --- | --- | --- |
| 1280px 이상 | [Coupon fields](#coupon-fields) | 할인 방식과 할인 값이 한 줄, 시작일과 종료일이 한 줄 |
| 1024px 이상 1280px 미만 | [Coupon fields](#coupon-fields) | 칸마다 한 줄 |

### Copy

**화면 문구**

| 구역 | 위치 | 문구 |
| --- | --- | --- |
| [Coupon fields](#coupon-fields) | 쿠폰 코드 칸 안내 | 영문 대문자, 숫자, 하이픈 4~20자 |
| [Coupon fields](#coupon-fields) | 쿠폰 코드 칸 입력 전 | 예: WELCOME-2026 |
| [Coupon fields](#coupon-fields) | 쿠폰 이름 칸 입력 전 | 쿠폰 이름 |
| [Coupon fields](#coupon-fields) | 시작일, 종료일 칸 입력 전 | 시작일, 종료일 |
| [Form actions](#form-actions) | 등록 성공 | 쿠폰을 등록했습니다. |
| [Form actions](#form-actions) | 초안 저장 성공 | 쿠폰을 초안으로 저장했습니다. |

## Structure

### Reuse

**재사용 부품**

| 필요 항목 | 사용 부품 | 사용 위치 |
| --- | --- | --- |
| 입력 칸 | `ui/text-field`, `ui/radio-group`, `ui/date-field` | [Coupon fields](#coupon-fields) |
| 버튼, 성공 문구 | `ui/button`, `ui/toast` | [Form actions](#form-actions) |

### Data and API

**호출 endpoint**

| Endpoint | 호출 위치 | 요청 값 |
| --- | --- | --- |
| `POST /api/coupons` | 저장 버튼 | 본문 `code` ← 쿠폰 코드 |
|  |  | 본문 `name` ← 쿠폰 이름 |
|  |  | 본문 `discountType` ← 할인 방식 |
|  |  | 본문 `discountValue` ← 할인 값 |
|  |  | 본문 `startDate`, `endDate` ← 사용 기간 |
|  |  | 본문 `quantity` ← 총 발급 수량 |
|  |  | 본문 `status` ← 누른 버튼 |

**응답 필드**

| 필드 | 형식 | 확인 |
| --- | --- | --- |
| `startDate`, `endDate` | `2026-12-01` | 캡처 `capture-coupons.json` 2026-12-03의 목록 응답 |
| `discountValue` | 정수. 정률 상한 = [percent-max](#percent-max) | 캡처 `capture-coupons.json` 2026-12-03 |
|  |  | 상한은 캡처에 없음 |
| 저장 응답 | `Coupon` | 캡처 대조 전. 저장 응답 캡처 없음. [Follow-up](#follow-up) |

**mock 응답**

| API | 응답 | 파일 |
| --- | --- | --- |
| `POST /api/coupons` | BE 전 = Kubb 생성기 기반의 201 1건 | `mock-coupon-create.ts` |

**mock 사례**

| 사례 | API | 변경 값 | 검사 |
| --- | --- | --- | --- |
| 코드 중복 | `POST /api/coupons` | 409 `COUPON_CODE_DUPLICATED` | CPF-020 |
| 서버 검증 실패 | `POST /api/coupons` | 400 `COUPON_INVALID_FIELD`, `field` = `endDate` | CPF-021 |
| 권한 없음 | `POST /api/coupons` | 403 | CPF-022 |
| 저장 500 | `POST /api/coupons` | 500 | CPF-023 |

### Errors

등록에 실패해도 입력값은 지우지 않습니다.

**공통 오류**

| 오류 | 반응과 화면 문구의 정의 |
| --- | --- |
| 401 | [project.md Errors](project.md#errors) `handleUnauthorized` |
| 네트워크 오류 | [project.md Errors](project.md#errors) `copy_network_error_text` |

**`POST /api/coupons` 오류**

| 코드 | 반응 | 화면 문구 | 검사 |
| --- | --- | --- | --- |
| 400 `COUPON_INVALID_FIELD` | 오류 응답의 `field` 칸에 서버 문구 표시, 그 칸으로 포커스 이동 | 서버 `message` 원문 | CPF-021 |
| 403 | 폼 자리에 권한 없음 안내 | [Permissions](#permissions)의 권한 미보유 시 화면 문구 | CPF-022 |
| 409 `COUPON_CODE_DUPLICATED` | 쿠폰 코드 칸에 오류 표시, 포커스 이동. 다른 칸의 값은 유지 | 이미 사용 중인 쿠폰 코드입니다. 다른 코드를 입력해 주세요. | CPF-020 |
| 5xx | 폼 위에 오류 안내. 저장 버튼을 다시 누르면 같은 요청 | 쿠폰을 저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요. | CPF-023 |

### State

입력값은 폼의 지역 상태로 두고 주소에 두지 않습니다.

**폼 상태 키**

| 키 | 기본값 | 변경 동작 |
| --- | --- | --- |
| `discountType` | `fixed` | 할인 방식 선택 |
|  |  | 변경 시 `discountValue`를 빈 값으로. [type-change-clears-value](#type-change-clears-value) |

### Rules

**표기 및 동작 규칙**

| 규칙 | 내용 | 코드 |
| --- | --- | --- |
| 코드 변환 | 입력 중 소문자를 대문자로 변환. [code-uppercase](#code-uppercase) | `normalizeCouponCode` |
| 저장 상태 | 초안 저장 = `draft`, 등록 = `active` | `getSaveStatus` |
| 할인 값 단위 | `fixed` = `원`, `percent` = `%` | `getDiscountUnit` |

### Tree

**파일 구성**

```text
src/page/coupon-new/
├── coupon-new-page.tsx       # 진입. 폼 조립. 권한 없음 안내
├── coupon-fields.tsx         # 입력 칸 6개
└── form-actions.tsx          # 취소, 초안 저장, 등록
```

## Check

### Scenarios

**`test/2-coupon-form/2.1-coupon-form.integration.spec.ts` 시나리오**

| ID | 구역 | 태그 | 시나리오 |
| --- | --- | --- | --- |
| CPF-001 | [Coupon fields](#coupon-fields) | mid | 할인 방식을 정률로 바꾸면 할인 값 단위가 %로 바뀌고 값이 비워집니다 |
| CPF-002 | [Coupon fields](#coupon-fields) | low | 소문자로 입력한 쿠폰 코드가 대문자로 표시됩니다 |
| CPF-003 | [Form actions](#form-actions) | high | 등록을 누르면 active 상태로 요청합니다 |
| CPF-004 | [Form actions](#form-actions) | mid | 초안 저장을 누르면 draft 상태로 요청합니다 |
| CPF-005 | [Responsive](#responsive) | low | 폭이 1280px 이상이면 할인 방식과 할인 값이 한 줄에 표시됩니다 |
| CPF-006 | [Responsive](#responsive) | low | 폭이 1280px 미만이면 입력 칸이 한 줄에 하나씩 표시됩니다 |
| CPF-007 | [Form actions](#form-actions) | mid | 제출 중에는 두 저장 버튼이 비활성입니다 |
| CPF-008 | [Permissions](#permissions) | high, negative | 운영자, 열람자, 역할 없음 사용자에게는 폼 자리에 권한 없음 안내가 표시됩니다 |
| CPF-009 | [Permissions](#permissions) | mid, negative | 운영자, 열람자, 역할 없음 사용자에게는 취소와 저장 버튼이 표시되지 않습니다 |
| CPF-010 | [Validation](#validation) | mid, negative | 쿠폰 코드가 비어 있으면 제출할 때 오류 글이 표시됩니다 |
| CPF-011 | [Validation](#validation) | mid, negative | 쿠폰 코드가 형식에 맞지 않으면 포커스를 옮길 때 오류 글이 표시됩니다 |
| CPF-012 | [Validation](#validation) | mid, negative | 쿠폰 이름이 비어 있으면 제출할 때 오류 글이 표시됩니다 |
| CPF-013 | [Validation](#validation) | mid, negative | 쿠폰 이름이 40자를 넘으면 입력하는 동안 오류 글이 표시됩니다 |
| CPF-014 | [Validation](#validation) | mid, negative | 정액 할인 값이 범위를 벗어나면 포커스를 옮길 때 오류 글이 표시됩니다 |
| CPF-015 | [Validation](#validation) | mid, negative | 정률 할인 값이 상한을 넘으면 포커스를 옮길 때 오류 글이 표시됩니다 |
| CPF-016 | [Validation](#validation) | mid, negative | 시작일이 종료일보다 늦으면 포커스를 옮길 때 오류 글이 표시됩니다 |
| CPF-017 | [Validation](#validation) | mid, negative | 총 발급 수량이 범위를 벗어나면 포커스를 옮길 때 오류 글이 표시됩니다 |
| CPF-020 | [Errors](#errors) | high, negative | 저장이 409면 쿠폰 코드 칸에 중복 오류가 표시되고 다른 입력값은 유지됩니다 |
| CPF-021 | [Errors](#errors) | mid, negative | 저장이 400이면 오류 응답의 칸에 서버 글이 표시됩니다 |
| CPF-022 | [Errors](#errors) | mid, negative | 저장이 403이면 폼 자리에 권한 없음 안내가 표시됩니다 |
| CPF-023 | [Errors](#errors) | mid, negative | 저장이 500이면 입력값이 유지되고 오류 안내가 표시됩니다 |

**`test/2-coupon-form/2.2-coupon-form.e2e.spec.ts` 시나리오**

| ID | 구역 | 태그 | 시나리오 |
| --- | --- | --- | --- |
| CPF-030 | [Form actions](#form-actions) | high | 등록에 성공하면 쿠폰 목록으로 이동하고 성공 글이 표시됩니다 |
| CPF-031 | [Form actions](#form-actions) | mid | 취소를 누르면 보던 조건 그대로 쿠폰 목록으로 돌아갑니다 |

## Reference

### Sources

**관련 정의**

- 자료별 기준 범위: [project.md Materials](project.md#materials)

**근거 자료 대조**

| 항목 | 자료 | 값 | 채택 |
| --- | --- | --- | --- |
| 정률 할인 상한 | 전달문 12-01 | 100% | spec (입력 규칙) |
|  | spec 12-01 | 90 | 질의 = [percent-max](#percent-max) |
| 수량 칸 이름 | 전달문 12-01 | 발급 수량 | Figma (문구) |
|  | Figma 12-08 | 총 발급 수량 |  |
|  | spec 12-01 | `quantity` |  |
| 1280px 미만 배치 | 전달문 12-01 | 칸마다 한 줄 | 전달문 (Figma에 없음) |
|  | Figma 12-08 | 1280px 프레임만 |  |
| 버튼 | 전달문 12-01 | 취소, 초안 저장, 등록 | 확정 |
|  | Figma 12-08 | 같은 3개 |  |
|  | spec 12-01 | `status` = `draft`, `active` |  |

**참조 자료**

| 자료 | 버전 | 파일 |
| --- | --- | --- |
| Figma 12-08 | 2026-12-08 | [10-02 쿠폰 등록.svg](<../../materials/10-02 쿠폰 등록.svg>) (대체 그림) |
| 전달문 12-01 | 2026-12-01 | [delivery-note-1201.md](../../materials/delivery-note-1201.md) |
| 전달문 12-08 | 2026-12-08 | [delivery-note-1208.md](../../materials/delivery-note-1208.md). 내용은 Figma 12-08 수정 4건 |
| spec | 2026-12-01, 커밋 `b7c41d9e` | [openapi-coupons.yaml](../../materials/openapi-coupons.yaml) |
| 응답 캡처 | 2026-12-03 | [capture-coupons.json](../../materials/capture-coupons.json) |

**그림 재생성 명령**

```bash
node script/blueprint/figma-capture.mjs img/coupon-form/figma-fields.png 30:100 30:111 30:112 30:113 30:114 30:115 30:116
node script/blueprint/figma-capture.mjs img/coupon-form/figma-actions.png 30:100 30:121 30:122 30:123
```

### Revisions

**개정 이력**

| 일자 | 근거 | 항목 | 변경 내용 | 처리 |
| --- | --- | --- | --- | --- |
| 2026-12-09 | Figma 12-08, 전달문 12-08 | 수량 칸 이름 | 발급 수량 → 총 발급 수량 | 반영. [Coupon fields](#coupon-fields) 6번 |
|  |  |  |  | [Validation](#validation)의 총 발급 수량 |
| 2026-12-02 | 전달문 12-01, spec 12-01 | 문서 | - | 최초 작성 |
