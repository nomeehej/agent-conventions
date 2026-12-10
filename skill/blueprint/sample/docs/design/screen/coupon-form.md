---
name: Coupon form
label: 쿠폰 등록. 입력 칸 6개, 초안 저장과 등록
created: 2026-12-02
revised: 2026-12-09
---

Design. Figma 12-08, spec 12-01, 전달문 12-08.
[쿠폰](../overview.md#glossary) 한 건을 입력하는 폼.
초안 저장과 등록 두 버튼.
`admin`만 접근.
저장에 성공하면 쿠폰 목록으로 이동.

## Overview

구역 2개, 화면 위에서 아래 순서.

| # | Region | Content |
| --- | --- | --- |
| 1 | [Coupon fields](#coupon-fields) | 입력 칸 6개. 할인 방식에 따라 할인 값의 단위가 바뀜 |
| 2 | [Form actions](#form-actions) | 취소, 초안 저장, 등록 |

- 대기, 빈 값, 실패 = [Loading, empty and errors](#loading-empty-and-errors). 완료 기준 = [Scope](#scope)
- 링크 걸린 글, 규칙, 부품은 여러 화면이 같이 씀. 정의는 [Shared](../shared.md)

## Scope

- In = [Overview](#overview)의 구역 2개. `admin`만
- Out = 쿠폰 수정, 초안 쿠폰 시작, 등록 전 미리보기
- Done when
  - [Scenarios](#scenarios) 표 전부 통과
  - 디자이너 승인. Figma 12-08과 화면을 1280px에서 나란히 비교
  - 좁은 폭은 [Responsive](#responsive) 표대로
  - 정률 상한 = [Q3](#q3)의 답대로

## Plan

구현 순서와 단계마다 검사 방법. Depends on = 그 단계가 기다리는 열린 질의.

| Stage | Work | Depends on | Check | Status |
| --- | --- | --- | --- | --- |
| 1 | 입력 칸, 버튼, 권한 | — | `npx playwright test --project=integration --grep 'CPF-00'` | Ready |
| 2 | 입력 칸 검증 규칙 | — | `npx playwright test --project=integration --grep 'CPF-01'` | Ready |
| 3 | 제출 오류 | — | `npx playwright test --project=integration --grep 'CPF-02'` | Ready |
| 4 | 검증. e2e | 2, 3 | `npx playwright test --project=e2e --grep 'CPF-03'` | Blocked |

막는 것 = 4단계 ← 2, 3단계.
열린 질의 [Q3](#q3)는 Fallback이 있어 단계를 막지 않음 → [Questions](#questions)

### Follow-up

- 저장 응답 모양. 캡처 대조 전. BE 환경 연결 뒤 대조

## Questions

열린 것 1개, 풀린 것 2개. 줄을 누르면 질의가 열림.

<details id="q3">
<summary><b>Q3</b> 정률 할인의 상한은 몇 퍼센트인가요? <code>Waiting on plan</code></summary>

| To | Blocks | Where |
| --- | --- | --- |
| 기획 | 없음 | [Coupon fields](#coupon-fields) › 할인 값 |

| Option | Answer | FE change |
| --- | --- | --- |
| A ![FE 추천](../img/star.svg) | 90%. spec의 `discountValue` 설명 | 상한 값 하나 |
| B | 100%. 전달문 12-01의 값. spec 변경은 BE에 요청 | 상한 값 하나. BE 요청 한 건 |

- Now = 상한 90. A대로 설계
- Why = 두 근거 자료의 값이 다름. 입력 규칙의 기준 = spec. [Materials](../overview.md#materials)
- Evidence = [전달문 12-01 등록](../../../materials/delivery-note-1201.md#등록), spec [`openapi-coupons.yaml`](../../../materials/openapi-coupons.yaml) 12-01의 `discountValue` 설명
- Fallback = A

</details>

<details id="d5">
<summary><b>D5</b> 쿠폰 코드 = 입력 중 대문자로 바꿈, 소문자를 오류로 거절하지 않음 <code>Dev decision 2026-12-03</code></summary>

| Asked | Answer |
| --- | --- |
| 소문자로 입력한 쿠폰 코드를 어떻게 하나요? | 입력 중 대문자로 바꿔 표시. 형식 오류는 그 밖의 글자에만 |

</details>

<details id="d7">
<summary><b>D7</b> 할인 방식 변경 = 입력해 둔 할인 값을 비움 <code>Dev decision 2026-12-09</code></summary>

| Asked | Answer |
| --- | --- |
| 할인 방식을 바꿀 때 입력해 둔 할인 값을 어떻게 하나요? | 비움. 정액과 정률의 입력 범위가 달라 옛 값이 오류가 되기 때문 |

</details>

# Screen

## Coupon fields

입력 칸 6개.
정액과 정률은 할인 값의 단위만 바꿈.

![입력 칸 Figma 12-08](../img/coupon-form/figma-fields.png)

| # | Part | Rule | Figma |
| --- | --- | --- | --- |
| 1 | 쿠폰 코드 | 입력 중 소문자를 대문자로 바꿈. [D5](#d5)<br>검증 = [Validation](#validation) | [![](../img/figma.svg) 30:111](<../../../materials/10-02 쿠폰 등록.svg#node-30-111>) |
| 2 | 쿠폰 이름 | 한 줄 글<br>목록 `쿠폰명` 열에 표시 | [![](../img/figma.svg) 30:112](<../../../materials/10-02 쿠폰 등록.svg#node-30-112>) |
| 3 | 할인 방식 | 정액, 정률 중 하나<br>기본값 = 정액 | [![](../img/figma.svg) 30:113](<../../../materials/10-02 쿠폰 등록.svg#node-30-113>) |
| 4 | 할인 값 | 단위 = 정액 `원`, 정률 `%`<br>방식을 바꾸면 값을 비움. [D7](#d7) | [![](../img/figma.svg) 30:114](<../../../materials/10-02 쿠폰 등록.svg#node-30-114>) |
| 5 | 사용 기간 | 시작일, 종료일 두 칸<br>표기 = [날짜](../shared.md#formatDate) | [![](../img/figma.svg) 30:115](<../../../materials/10-02 쿠폰 등록.svg#node-30-115>) |
| 6 | 총 발급 수량 | 정수. 단위 `개`<br>표기 = [숫자와 단위](../shared.md#formatNumber) | [![](../img/figma.svg) 30:116](<../../../materials/10-02 쿠폰 등록.svg#node-30-116>) |

## Form actions

버튼 3개.
두 저장 버튼은 요청의 `status` 값만 다름.

![버튼 줄 Figma 12-08](../img/coupon-form/figma-actions.png)

| # | Part | Rule | Figma |
| --- | --- | --- | --- |
| 1 | 취소 | 누름 = [목록으로 돌아오기](../shared.md#backToCouponList)<br>입력값은 버림 | [![](../img/figma.svg) 30:121](<../../../materials/10-02 쿠폰 등록.svg#node-30-121>) |
| 2 | 초안 저장 | 누름 = 검증 통과 때 `status` = `draft`로 요청 | [![](../img/figma.svg) 30:122](<../../../materials/10-02 쿠폰 등록.svg#node-30-122>) |
| 3 | 등록 | 누름 = 검증 통과 때 `status` = `active`로 요청 | [![](../img/figma.svg) 30:123](<../../../materials/10-02 쿠폰 등록.svg#node-30-123>) |

| API | Hook | For |
| --- | --- | --- |
| `POST /api/coupons` | `usePostCoupon` | 초안 저장, 등록. 성공 = [저장 뒤 이동](../shared.md#afterCouponSaved) |

```mermaid
flowchart LR
	input("입력 중") -->|제출| check("검증") --> request("저장 요청") --> list("목록 이동")
```

## Responsive

1280px 아래에서 칸 배치만 바뀜.
지원 폭 = [Constraints](../overview.md#constraints)

| Width | Region | Change |
| --- | --- | --- |
| 1280px 이상 | [Coupon fields](#coupon-fields) | 할인 방식과 할인 값이 한 줄, 시작일과 종료일이 한 줄 |
| 1024px 이상 1280px 미만 | [Coupon fields](#coupon-fields) | 칸마다 한 줄 |

## Loading, empty and errors

제출 중과 실패만 있음.
입력 칸에는 빈 값 상태가 없음.

| Region | 대기 | 빈 값 | 실패 | Check |
| --- | --- | --- | --- | --- |
| [Form actions](#form-actions) | 제출 중 두 저장 버튼 비활성 | — | 입력값 유지. 코드별 반응 = [Errors](#errors) | [CPF-007](#test-cpf-007) |

## Permissions

관리자만 폼을 봄.
역할 정의 = [Roles](../overview.md#roles)

| Role | Sees | Can do |
| --- | --- | --- |
| `admin` | 등록 폼 | 입력, 초안 저장, 등록 |
| `operator`, `viewer` | 폼 없음 | 목록으로 돌아가기 |

| Region | Who | Without permission |
| --- | --- | --- |
| [Coupon fields](#coupon-fields) | `operator`, `viewer`, 역할 없음 | 폼 자리에 안내와 목록 링크. 입력 칸 없음<br>쿠폰을 등록할 권한이 없습니다. |
| [Form actions](#form-actions) | `operator`, `viewer`, 역할 없음 | 숨김 |

## Validation

입력 칸 5개에 규칙 8개.
서버 400, 409 = [Errors](#errors).
정률 상한 = [Q3](#q3)의 Fallback

| Field | Rule | When | Message | Check |
| --- | --- | --- | --- | --- |
| 쿠폰 코드 | 필수 | 제출 | 쿠폰 코드를 입력해 주세요. | [CPF-010](#test-cpf-010) |
| 쿠폰 코드 | 영문 대문자, 숫자, 하이픈 4~20자 | 포커스 이탈 | 쿠폰 코드는 영문 대문자, 숫자, 하이픈으로 4자에서 20자까지 입력할 수 있습니다. | [CPF-011](#test-cpf-011) |
| 쿠폰 이름 | 필수 | 제출 | 쿠폰 이름을 입력해 주세요. | [CPF-012](#test-cpf-012) |
| 쿠폰 이름 | 40자 이하 | 입력 중 | 쿠폰 이름은 40자까지 입력할 수 있습니다. | [CPF-013](#test-cpf-013) |
| 할인 값 | 정액이면 100원 단위로 100 이상 1,000,000 이하 | 포커스 이탈 | 정액은 100원 단위로 100원에서 1,000,000원까지 입력할 수 있습니다. | [CPF-014](#test-cpf-014) |
| 할인 값 | 정률이면 1 이상 90 이하 정수 | 포커스 이탈 | 정률은 1%에서 90%까지 입력할 수 있습니다. | [CPF-015](#test-cpf-015) |
| 사용 기간 | 시작일이 종료일보다 늦지 않음 | 포커스 이탈 | 시작일은 종료일보다 늦을 수 없습니다. | [CPF-016](#test-cpf-016) |
| 총 발급 수량 | 1 이상 100,000 이하 정수 | 포커스 이탈 | 총 발급 수량은 1개에서 100,000개까지 입력할 수 있습니다. | [CPF-017](#test-cpf-017) |

## Copy

오류 글 = [Errors](#errors), 검증 글 = [Validation](#validation), 권한 없음 글 = [Permissions](#permissions)

| Region | Where | Text |
| --- | --- | --- |
| [Coupon fields](#coupon-fields) | 쿠폰 코드 안내 | 영문 대문자, 숫자, 하이픈 4~20자 |
| [Coupon fields](#coupon-fields) | 쿠폰 코드 입력 전 | 예: WELCOME-2026 |
| [Coupon fields](#coupon-fields) | 쿠폰 이름 입력 전 | 쿠폰 이름 |
| [Coupon fields](#coupon-fields) | 시작일, 종료일 입력 전 | 시작일, 종료일 |
| [Form actions](#form-actions) | 등록 성공 | 쿠폰을 등록했습니다. |
| [Form actions](#form-actions) | 초안 저장 성공 | 쿠폰을 초안으로 저장했습니다. |

# Structure

## Reuse

이미 있는 부품을 쓰는 자리.

| Need | Use | Where |
| --- | --- | --- |
| 입력 칸 | `ui/text-field`, `ui/radio-group`, `ui/date-field` | [Coupon fields](#coupon-fields) |
| 버튼, 성공 글 | `ui/button`, `ui/toast` | [Form actions](#form-actions) |

## Data and API

| Endpoint | Caller | Query ← Source |
| --- | --- | --- |
| `POST /api/coupons` | 저장 버튼 | 본문 `code` ← 쿠폰 코드. `name` ← 쿠폰 이름. `discountType` ← 할인 방식. `discountValue` ← 할인 값. `startDate`, `endDate` ← 사용 기간. `quantity` ← 총 발급 수량. `status` ← 누른 버튼 |

| Field | Shape | Checked |
| --- | --- | --- |
| `startDate`, `endDate` | `2026-12-01` | 캡처 `capture-coupons.json` 2026-12-03 목록 응답 |
| `discountValue` | 정수. 정률 상한 = [Q3](#q3) | 캡처 `capture-coupons.json` 2026-12-03. 상한은 캡처에 없음 |
| 저장 응답 | `Coupon` | 캡처 대조 전. 저장 응답 캡처 없음. Follow-up |

### Mock

| API | Response | File |
| --- | --- | --- |
| `POST /api/coupons` | BE 전 = Kubb 생성기 위 201 한 건 | `mock-coupon-create.ts` |

| Case | API | Override | Check |
| --- | --- | --- | --- |
| 코드 중복 | `POST /api/coupons` | 409 `COUPON_CODE_DUPLICATED` | [CPF-020](#test-cpf-020) |
| 서버 검증 실패 | `POST /api/coupons` | 400 `COUPON_INVALID_FIELD`, `field` = `endDate` | [CPF-021](#test-cpf-021) |
| 권한 없음 | `POST /api/coupons` | 403 | [CPF-022](#test-cpf-022) |
| 저장 500 | `POST /api/coupons` | 500 | [CPF-023](#test-cpf-023) |

## Errors

등록 실패는 입력값을 지우지 않음.
401과 네트워크 끊김은 [Shared](../shared.md#errors)의 반응과 글.

| Endpoint | Status or code | Reaction | Copy | Check |
| --- | --- | --- | --- | --- |
| `POST /api/coupons` | 400 `COUPON_INVALID_FIELD` | 오류 응답의 `field` 칸에 서버 글을 표시하고 그 칸에 포커스 | 서버 `message` 그대로 | [CPF-021](#test-cpf-021) |
| `POST /api/coupons` | 403 | 폼 자리에 권한 없음 안내. [Without permission](#permissions) | [Without permission](#permissions)의 글 | [CPF-022](#test-cpf-022) |
| `POST /api/coupons` | 409 `COUPON_CODE_DUPLICATED` | 쿠폰 코드 칸에 오류 표시, 포커스 이동<br>다른 칸 값은 유지 | 이미 사용 중인 쿠폰 코드입니다. 다른 코드를 입력해 주세요. | [CPF-020](#test-cpf-020) |
| `POST /api/coupons` | 5xx | 폼 위에 오류 안내<br>저장 버튼을 다시 누르면 같은 요청 | 쿠폰을 저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요. | [CPF-023](#test-cpf-023) |

## State

| Key | Default | Changed by |
| --- | --- | --- |
| `discountType` | `fixed` | 할인 방식 선택. 바뀌면 `discountValue`를 비움. [D7](#d7) |

- 입력값 = 폼 지역. 주소에 두지 않음

## Rules

| Rule | Detail | Code |
| --- | --- | --- |
| 코드 변환 | 입력 중 소문자를 대문자로 바꿈. [D5](#d5) | `toCouponCode` |
| 저장 상태 | 초안 저장 = `draft`, 등록 = `active` | `getSaveStatus` |
| 할인 값 단위 | `fixed` = `원`, `percent` = `%` | `getDiscountUnit` |

## Tree

```text [src/page/coupon-new/]
├── coupon-new-page.tsx        // 진입. 폼 조립. 권한 없음 안내
├── coupon-fields.tsx          // 입력 칸 6개
└── form-actions.tsx           // 취소, 초안 저장, 등록
```

# Check

## Scenarios

구현 전에 적는 완료 기준.
테스트 제목 = `[ID] 문장` 그대로.
ID 십의 자리 = Plan 단계 묶음. 00 = 1단계, 01 = 2단계, 02 = 3단계, 03 = 4단계

### 2.1 coupon-form.integration

`test/2-coupon-form/2.1-coupon-form.integration.spec.ts`

| ID | Region | Scenario | Tag | Layer |
| --- | --- | --- | --- | --- |
| <a id="test-cpf-001"></a>CPF-001 | [Coupon fields](#coupon-fields) | 할인 방식을 정률로 바꾸면 할인 값 단위가 %로 바뀌고 값이 비워진다 | mid | integration |
| <a id="test-cpf-002"></a>CPF-002 | [Coupon fields](#coupon-fields) | 소문자로 입력한 쿠폰 코드가 대문자로 표시된다 | low | integration |
| <a id="test-cpf-003"></a>CPF-003 | [Form actions](#form-actions) | 등록을 누르면 active 상태로 요청한다 | high | integration |
| <a id="test-cpf-004"></a>CPF-004 | [Form actions](#form-actions) | 초안 저장을 누르면 draft 상태로 요청한다 | mid | integration |
| <a id="test-cpf-005"></a>CPF-005 | [Responsive](#responsive) | 폭이 1280px 이상이면 할인 방식과 할인 값이 한 줄에 표시된다 | low | integration |
| <a id="test-cpf-006"></a>CPF-006 | [Responsive](#responsive) | 폭이 1280px 미만이면 입력 칸이 한 줄에 하나씩 표시된다 | low | integration |
| <a id="test-cpf-007"></a>CPF-007 | [Loading, empty and errors](#loading-empty-and-errors) | 제출 중에는 두 저장 버튼이 비활성이다 | mid | integration |
| <a id="test-cpf-008"></a>CPF-008 | [Permissions](#permissions) | 운영자, 열람자, 역할 없음 사용자에게는 폼 자리에 권한 없음 안내가 표시된다 | high<br>negative | integration |
| <a id="test-cpf-009"></a>CPF-009 | [Permissions](#permissions) | 운영자, 열람자, 역할 없음 사용자에게는 취소와 저장 버튼이 표시되지 않는다 | mid<br>negative | integration |
| <a id="test-cpf-010"></a>CPF-010 | [Validation](#validation) | 쿠폰 코드가 비어 있으면 제출할 때 오류 글이 표시된다 | mid<br>negative | integration |
| <a id="test-cpf-011"></a>CPF-011 | [Validation](#validation) | 쿠폰 코드가 형식에 맞지 않으면 포커스를 옮길 때 오류 글이 표시된다 | mid<br>negative | integration |
| <a id="test-cpf-012"></a>CPF-012 | [Validation](#validation) | 쿠폰 이름이 비어 있으면 제출할 때 오류 글이 표시된다 | mid<br>negative | integration |
| <a id="test-cpf-013"></a>CPF-013 | [Validation](#validation) | 쿠폰 이름이 40자를 넘으면 입력하는 동안 오류 글이 표시된다 | mid<br>negative | integration |
| <a id="test-cpf-014"></a>CPF-014 | [Validation](#validation) | 정액 할인 값이 범위를 벗어나면 포커스를 옮길 때 오류 글이 표시된다 | mid<br>negative | integration |
| <a id="test-cpf-015"></a>CPF-015 | [Validation](#validation) | 정률 할인 값이 상한을 넘으면 포커스를 옮길 때 오류 글이 표시된다 | mid<br>negative | integration |
| <a id="test-cpf-016"></a>CPF-016 | [Validation](#validation) | 시작일이 종료일보다 늦으면 포커스를 옮길 때 오류 글이 표시된다 | mid<br>negative | integration |
| <a id="test-cpf-017"></a>CPF-017 | [Validation](#validation) | 총 발급 수량이 범위를 벗어나면 포커스를 옮길 때 오류 글이 표시된다 | mid<br>negative | integration |
| <a id="test-cpf-020"></a>CPF-020 | [Errors](#errors) | 저장이 409면 쿠폰 코드 칸에 중복 오류가 표시되고 다른 입력값은 유지된다 | high<br>negative | integration |
| <a id="test-cpf-021"></a>CPF-021 | [Errors](#errors) | 저장이 400이면 오류 응답의 칸에 서버 글이 표시된다 | mid<br>negative | integration |
| <a id="test-cpf-022"></a>CPF-022 | [Errors](#errors) | 저장이 403이면 폼 자리에 권한 없음 안내가 표시된다 | mid<br>negative | integration |
| <a id="test-cpf-023"></a>CPF-023 | [Errors](#errors) | 저장이 500이면 입력값이 유지되고 오류 안내가 표시된다 | mid<br>negative | integration |

### 2.2 coupon-form.e2e

`test/2-coupon-form/2.2-coupon-form.e2e.spec.ts`

| ID | Region | Scenario | Tag | Layer |
| --- | --- | --- | --- | --- |
| <a id="test-cpf-030"></a>CPF-030 | [Form actions](#form-actions) | 등록에 성공하면 쿠폰 목록으로 이동하고 성공 글이 표시된다 | high | e2e |
| <a id="test-cpf-031"></a>CPF-031 | [Form actions](#form-actions) | 취소를 누르면 보던 조건 그대로 쿠폰 목록으로 돌아간다 | mid | e2e |

# Reference

## Sources

<details open>
<summary>근거 자료 대조</summary>

| Item | 전달문 12-01 | Figma 12-08 | spec 12-01 | Decision |
| --- | --- | --- | --- | --- |
| 정률 할인 상한 | 100% | — | 90 | spec (입력 규칙). 전달문과 달라 질의 → [Q3](#q3) |
| 수량 칸 이름 | 발급 수량 | 총 발급 수량 | `quantity` | Figma (문구) |
| 1280px 미만 배치 | 칸마다 한 줄 | 1280px 프레임만 | — | 전달문 (Figma에 없음) |
| 버튼 | 취소, 초안 저장, 등록 | 같은 3개 | `status` = `draft`, `active` | 확정 |

</details>

<details open>
<summary>Read sources</summary>

- Figma 12-08 [쿠폰 등록](<../../../materials/10-02 쿠폰 등록.svg>), 대체 그림
- 전달문 [12-01](../../../materials/delivery-note-1201.md), [12-08](../../../materials/delivery-note-1208.md)
- spec [`openapi-coupons.yaml`](../../../materials/openapi-coupons.yaml) 12-01, 커밋 `b7c41d9e`
- 응답 캡처 [`capture-coupons.json`](../../../materials/capture-coupons.json) 12-03

</details>

<details open>
<summary>Recapture figures</summary>

```sh
node script/blueprint/figma-capture.mjs img/coupon-form/figma-fields.png 30:100 30:111 30:112 30:113 30:114 30:115 30:116
node script/blueprint/figma-capture.mjs img/coupon-form/figma-actions.png 30:100 30:121 30:122 30:123
```

</details>
