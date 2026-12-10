---
name: Shared
label: 공통 명세. 쿠폰 목록과 쿠폰 등록이 같이 쓰는 이동, 오류 반응, 표기
created: 2026-12-02
---

두 화면 이상이 같이 쓰는 동작을 한 번만 정하는 곳.

| Group | Used by | What |
| --- | --- | --- |
| [Navigation](#navigation) | 쿠폰 목록, 쿠폰 등록 | 등록으로 가고 목록으로 돌아오는 약속 |
| [Errors](#errors) | 모든 화면 | 로그인 만료, 네트워크 끊김의 반응과 글 |
| [Format](#format) | 쿠폰 목록, 쿠폰 등록 | 날짜와 숫자 표기 |

## Navigation

| What | Rule | Code |
| --- | --- | --- |
| <a id="goToCouponForm"></a>등록으로 이동 | 목록의 쿠폰 등록 버튼 → `coupons/new`. `admin`만 | `goToCouponForm` |
| <a id="backToCouponList"></a>목록으로 돌아오기 | 취소와 브라우저 뒤로 → 보던 목록 그대로. 조건과 페이지는 주소에 있음 ([D2](questions.md#d2)) | `backToCouponList` |
| <a id="afterCouponSaved"></a>저장 뒤 이동 | 목록으로. 상태 = 저장한 상태, 검색어 없음, 1페이지. 성공 글은 목록에서 표시 | `afterCouponSaved` |

## Errors

| What | Rule | Code |
| --- | --- | --- |
| <a id="handleUnauthorized"></a>로그인 만료 | 로그인 화면으로 이동. 이동 전 주소를 돌아올 곳으로 보관. 글 = 기존 콘솔의 공통 문구. [전달문 12-01](../../materials/delivery-note-1201.md#환경) 환경 | `handleUnauthorized` |
| <a id="copy_network_error_text"></a>네트워크 끊김 | 요청한 구역 자리에서 다시 시도. 입력한 값은 그대로. 글 = 기존 콘솔의 공통 문구. [전달문 12-01](../../materials/delivery-note-1201.md#환경) 환경 | `copy_network_error_text` |

## Format

| What | Rule | Code |
| --- | --- | --- |
| <a id="formatDate"></a>날짜 | `YYYY-MM-DD` 하나. 기간은 `시작일 ~ 종료일` | `formatDate` |
| <a id="formatNumber"></a>숫자와 단위 | 천 단위 쉼표. 단위는 숫자 뒤에 붙임. 예 = 12,000원, 100개 | `formatNumber` |
