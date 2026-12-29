# 관리자 콘솔 쿠폰 관리 프로젝트 설계서

**문서 정보**

| 항목 | 내용 |
| --- | --- |
| 프로젝트 | 관리자 콘솔 쿠폰 관리 |
| 상태 | Design |
| 작성일 | 2026-12-02 |
| 개정일 | 2026-12-09. 이력은 [Revisions](#revisions) |
| 근거 자료 | Figma 12-08, spec 12-01, 응답 캡처 12-03, 전달문 12-01과 12-08 |

**목차**

- [Overview](#overview): 화면별 파일, 경로, 상태
  - [Routes](#routes): 라우트 구조와 공통 틀
- [Questions](#questions): 프로젝트 전체에 걸친 질의와 결정
  - [list-state-in-url](#list-state-in-url): 개발 결정. 목록 조건의 보관 위치
- [Domain](#domain): 역할, 용어, 상태 전이, 제약
  - [Roles](#roles): 역할별 담당 업무와 코드
  - [Glossary](#glossary): 도메인 용어의 뜻과 코드
  - [Lifecycle](#lifecycle): 쿠폰 상태와 상태 전이
  - [Constraints](#constraints): 설계의 전제 제약과 적용 범위
- [Shared](#shared): 두 화면 이상의 공통 동작
  - [Navigation](#navigation): 화면 간 이동 규칙과 코드 이름
  - [Errors](#errors): 공통 오류의 반응과 화면 문구
  - [Format](#format): 날짜와 숫자의 표기 규칙
- [Structure](#structure): 코드로 구현하는 사항의 공통 기반
  - [Data and API](#data-and-api): spec 판, 생성 명령, 응답 캡처, 호출 endpoint
  - [Tests](#tests): 테스트 폴더 구성
  - [Conventions](#conventions): 적용 skill과 프로젝트 예외
- [Reference](#reference): 근거 자료와 개정 이력
  - [Materials](#materials): 자료별 기준 범위와 자료 불일치 시의 기준
  - [Revisions](#revisions): 개정 일자, 근거, 변경 내용

## Overview

**화면**

| 화면 | 파일 | 경로 | 상태 |
| --- | --- | --- | --- |
| 쿠폰 목록 | [coupon-list.md](coupon-list.md) | `coupons` | Design |
| 쿠폰 등록 | [coupon-form.md](coupon-form.md) | `coupons/new` | Design |

### Routes

**라우트 구조**

```text
src/routes.tsx
└── admin/
    └── RootFrame             # 인증, 공통 틀
        └── coupons           # 쿠폰 목록
            └── new           # 쿠폰 등록
```

**관련 정의**

- 목록과 등록 사이의 이동: [Navigation](#navigation)
- 로그인 만료 시 처리: [Errors](#errors)

## Questions

### list-state-in-url

> 목록 조건(상태, 검색어, 페이지)은 어디에 보관합니까?

**질의 정보**

| 항목 | 내용 |
| --- | --- |
| 답변자 | 개발 |
| 상태 | Dev decision 2026-12-02 |
| 답변 | 주소에 보관. 화면 상태에는 미보관 |
|  | 주소 키 = `status`, `keyword`, `page` |
| 결정 사유 | 새로고침과 뒤로 가기에서 조건 복원. 화면 상태 보관 대안 기각 |
| 영향 범위 | [coupon-list.md State](coupon-list.md#state) |
|  | [Navigation](#navigation) `backToCouponList` |

## Domain

### Roles

**역할**

| 역할 | 담당 업무 | 코드 |
| --- | --- | --- |
| 관리자 | 쿠폰 등록, 일시 중지, 재개 | `admin` |
| 운영자 | 쿠폰 조회, 일시 중지, 재개 | `operator` |
| 열람자 | 쿠폰 조회만 | `viewer` |

**관련 정의**

- 화면별 권한: [coupon-list.md Permissions](coupon-list.md#permissions), [coupon-form.md Permissions](coupon-form.md#permissions)

### Glossary

**용어**

| 용어 | 뜻 | 코드 |
| --- | --- | --- |
| 쿠폰 | 주문 시 고객에게 할인을 제공하는 코드 1건 | `Coupon` |
| 쿠폰 코드 | 고객이 결제 시 입력하는 문자열. 쿠폰마다 하나, 중복 없음 | `code` |
| 쿠폰 상태 | 쿠폰의 진행 단계. 전이는 [Lifecycle](#lifecycle) | `CouponStatus` |
| 할인 방식 | 정액 = 금액만큼 할인, 정률 = 비율만큼 할인 | `DiscountType` |
| 총 발급 수량 | 쿠폰 하나로 사용 가능한 총 횟수 | `quantity` |
| 사용 현황 | 사용 횟수와 총 발급 수량 | `usedCount` |

### Lifecycle

초안 쿠폰을 시작하는 화면은 이번 범위 밖이므로 `draft` → `active` 전이는 정의만 두고 화면을 만들지 않습니다.

**쿠폰 상태**

| 상태 | 코드 | 비고 |
| --- | --- | --- |
| 초안 | `draft` | 초안 저장으로 생성 |
| 진행 중 | `active` | 등록으로 생성 |
| 일시 중지 | `paused` | - |
| 만료 | `expired` | 최종 상태 |

**쿠폰 상태 전이**

| 이전 상태 | 다음 상태 | 계기 | 주체 | 출처 |
| --- | --- | --- | --- | --- |
| - | `draft` | 초안 저장 | `admin` | [coupon-form.md Form actions](coupon-form.md#form-actions) |
| - | `active` | 등록 | `admin` | [coupon-form.md Form actions](coupon-form.md#form-actions) |
| `draft` | `active` | 시작 | `admin` | 전달문 12-01 쿠폰 상태 |
| `active` | `paused` | 중지 | `admin`, `operator` | 전달문 12-01 쿠폰 상태 |
| `paused` | `active` | 재개 | `admin`, `operator` | 전달문 12-01 쿠폰 상태 |
| `draft` | `expired` | 종료 | 시스템 | 전달문 12-01 쿠폰 상태 |
| `active` | `expired` | 종료 | 시스템 | 전달문 12-01 쿠폰 상태 |
| `paused` | `expired` | 종료 | 시스템 | 전달문 12-01 쿠폰 상태 |

### Constraints

**제약**

| 항목 | 제약 | 적용 범위 | 출처 |
| --- | --- | --- | --- |
| 데이터 규모 | 쿠폰 5만 건. 목록은 서버 페이지만 | 쿠폰 목록 | 전달문 12-01 환경 |
| 브라우저 | Chrome 120 이상, Edge 120 이상 | 모든 화면 | 전달문 12-01 환경 |
| 폭 | 1024px 이상만 지원 | 모든 화면 | 전달문 12-01 환경 |
| 성능 | 목록 첫 표시 1초 이내. 한 페이지 20건 기준 | 쿠폰 목록 | 전달문 12-01 환경 |

## Shared

**공통 동작**

| 절 | 사용 화면 | 내용 |
| --- | --- | --- |
| [Navigation](#navigation) | 쿠폰 목록, 쿠폰 등록 | 등록 화면 이동과 목록 복귀 |
| [Errors](#errors) | 모든 화면 | 로그인 만료, 네트워크 오류의 반응과 화면 문구 |
| [Format](#format) | 쿠폰 목록, 쿠폰 등록 | 날짜와 숫자 표기 |

### Navigation

**공통 이동**

| 동작 | 규칙 | 코드 |
| --- | --- | --- |
| 등록 화면 이동 | 목록의 쿠폰 등록 버튼 → `coupons/new` | `goToCouponForm` |
|  | `admin` 전용 |  |
| 목록 복귀 | 취소와 브라우저 뒤로 가기 → 보던 목록 그대로 | `backToCouponList` |
|  | 조건과 페이지는 주소에 보관. [list-state-in-url](#list-state-in-url) |  |
| 저장 후 이동 | 목록으로 이동 | `afterCouponSaved` |
|  | 상태 = 저장한 상태, 검색어 없음, 1페이지 |  |
|  | 성공 문구는 목록에서 표시 |  |

### Errors

**공통 오류**

| 오류 | 반응 | 화면 문구 | 코드 |
| --- | --- | --- | --- |
| 로그인 만료 | 로그인 화면으로 이동 | 기존 콘솔의 공통 문구 | `handleUnauthorized` |
|  | 이동 전 주소를 복귀 위치로 보관 | 출처 = 전달문 12-01 환경 |  |
| 네트워크 오류 | 요청한 구역 자리에서 다시 시도 | 기존 콘솔의 공통 문구 | `copy_network_error_text` |
|  | 입력값 유지 | 출처 = 전달문 12-01 환경 |  |

### Format

**공통 표기**

| 항목 | 규칙 | 코드 |
| --- | --- | --- |
| 날짜 | `YYYY-MM-DD` 하나. 기간은 `시작일 ~ 종료일` | `formatDate` |
| 숫자와 단위 | 천 단위 쉼표. 단위는 숫자 뒤에 붙여 표기 | `formatNumber` |
|  | 예 = 12,000원, 100개 |  |

## Structure

### Data and API

**spec 및 응답 캡처**

| 항목 | 내용 |
| --- | --- |
| spec | `openapi-coupons.yaml` 12-01, 커밋 `b7c41d9e` |
| 생성 명령 | `npm run kubb:generate` |
| 응답 캡처 | `capture-coupons.json` 12-03, BE dev server |
|  | 필드 값과 형식의 확인 자료 |

**앱 호출 endpoint**

| Endpoint | 호출 화면 | spec |
| --- | --- | --- |
| `GET /api/coupons` | 쿠폰 목록 | 있음 |
| `PATCH /api/coupons/{couponId}/status` | 쿠폰 목록 | 없음. FE 제안, BE 확정 전 |
|  |  | [coupon-list.md Expected from BE](coupon-list.md#expected-from-be) |
| `POST /api/coupons` | 쿠폰 등록 | 있음 |

**spec과 응답 캡처의 불일치**

| 필드 | spec | 응답 캡처 | 질의 |
| --- | --- | --- | --- |
| `quantity` | 정수 필수 | `null` 1건 | [coupon-list.md usage-no-limit](coupon-list.md#usage-no-limit) |

### Tests

**테스트 폴더**

```text
test/
├── 1-coupon-list/            # 쿠폰 목록. integration, e2e
└── 2-coupon-form/            # 쿠폰 등록. integration, e2e
```

### Conventions

**적용 skill 및 예외**

| 항목 | 내용 |
| --- | --- |
| 적용 skill | `convention-blueprint`, `convention-react`, `convention-css` |
|  | `convention-typescript`, `convention-testing` |
| 프로젝트 예외 | 없음 |

## Reference

### Materials

**자료별 기준 범위**

| 자료 | 기준 항목 | 기재 위치 |
| --- | --- | --- |
| Figma 12-08 | 모양, 배치, 문구, 색, 표기 | 화면 설계서의 구역 절, 그림 |
| 전달문 12-01, 12-08 | 기능과 데이터. 기획 데모 없음 | 화면 설계서의 구역 절 |
|  | 기능 범위, 지원 환경, 데이터 규모 | 화면 설계서의 Scope, [Constraints](#constraints) |
|  | Figma에 없는 문구 | 화면 설계서의 Copy |
| spec 12-01 | endpoint, 필드 이름과 타입, 입력 규칙 | 화면 설계서의 Data and API, Validation |
| 응답 캡처 12-03 | 실제 값, 응답 형식 | 화면 설계서의 Data and API |

**자료 불일치 시 기준**

| 항목 | 기준 | 관련 질의 |
| --- | --- | --- |
| 전달문 | 근거 자료 | - |
|  | 가리키는 자료가 있으면 그 자료, 없으면 전달문 |  |
| 사용자 결정 | 자동 번복 없음. 새 근거와 어긋나면 재질의 | [coupon-list.md status-default](coupon-list.md#status-default) |
|  | 예 = [coupon-list.md expired-in-list](coupon-list.md#expired-in-list)의 답변과 Figma 12-08 메모의 불일치 |  |
| 열 순서, 열 머리 문구 | Figma (배치, 문구) | - |
| 안쪽 간격 | 프로젝트 기본값 | - |
| 정률 할인 상한 | spec (입력 규칙) 90. 전달문 100과 불일치 | [coupon-form.md percent-max](coupon-form.md#percent-max) |
| 총 발급 수량 | spec 정수, 캡처 `null` 1건 | [coupon-list.md usage-no-limit](coupon-list.md#usage-no-limit) |
| 상태 변경 endpoint | spec에 없음 → mock | - |

### Revisions

**개정 이력**

| 일자 | 근거 | 항목 | 변경 내용 | 처리 |
| --- | --- | --- | --- | --- |
| 2026-12-09 | Figma 12-08, 전달문 12-08 | 총 발급 수량 용어 | 발급 수량 → 총 발급 수량 | 반영. [Glossary](#glossary) |
| 2026-12-02 | 전달문 12-01, spec 12-01 | 문서 | - | 최초 작성 |
