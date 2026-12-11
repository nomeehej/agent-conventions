# 쿠폰 목록 (coupon-list)

경로 `coupons`. design. 작성 2026-12-02, 수정 2026-12-09

- 상태와 검색어로 거른 쿠폰 표
- 진행 중 쿠폰의 일시 중지와 재개
- 쿠폰 등록 화면으로 이동

## 기준 자료

- 자료마다 무엇의 기준인지 = @project/materials
- figma = Figma 12-08 (2026-12-08). 파일 10-01 쿠폰 목록.svg (대체 그림)
- note-1201 = 전달문 12-01 (2026-12-01). 파일 delivery-note-1201.md
- note-1208 = 전달문 12-08 (2026-12-08). 파일 delivery-note-1208.md. 이 판의 내용은 Figma 12-08 수정 네 가지
- spec = spec (2026-12-01, 커밋 b7c41d9e). 파일 openapi-coupons.yaml
- capture = 응답 캡처 (2026-12-03). 파일 capture-coupons.json

자료끼리 어긋난 것

- 열 순서 → Figma (배치)
  - 전달문 12-01 = 코드, 이름, 할인, 기간, 상태, 사용 현황, 작업
  - Figma = 상태, 코드, 쿠폰명, 할인, 사용 기간, 사용 현황, 작업
- 이름 열 머리 → Figma (문구)
  - 전달문 12-01 = 쿠폰 이름
  - Figma = 쿠폰명
  - spec = `name`
- 일시 중지 칩 색 → Figma (색)
  - Figma = 주황
- 행 간격 → 프로젝트 기본값 (안쪽 치수)
  - Figma = 넓음
- 상태 선택 기본값 → 사용자 답 @expired-in-list 전체가 먼저 → @status-default
  - 전달문 12-08 = 진행 중
  - Figma 메모 = 진행 중
- 총 발급 수량 값 → @usage-no-limit
  - Figma = `128 / 1,000` 꼴
  - spec = `quantity` 정수 필수
  - 캡처 = `null` 1건
- 상태 변경 endpoint → FE 제안과 mock. @api-status
  - 전달문 12-01 = 있음. spec 준비 중
  - Figma = 작업 버튼
  - spec = 없음

그림 다시 찍기

- `node script/blueprint/figma-capture.mjs img/coupon-list/figma-filter.png 20:100 20:112 20:114 20:116 20:118 +20:101`
- `node script/blueprint/figma-capture.mjs img/coupon-list/figma-table.png 20:100 20:131 20:151 20:152 20:153 20:170`
- `node script/blueprint/figma-capture.mjs img/coupon-list/question-b4.png 20:100 20:152 +20:131 +20:141`

## 물을 것

### @usage-no-limit (BE)

총 발급 수량이 없는 쿠폰의 사용 현황은 어떻게 표시하나요?

- A 추천. 총 발급 수량이 없음 = 제한 없는 쿠폰 → `사용 수 / 제한 없음`으로 표시
- B. 총 발급 수량이 없음 = 서버 오류. BE가 값을 채워 보냄 → 없음. spec의 정수 그대로
- 지금 = `quantity`. 캡처 `VIP-LEGACY` 행의 값이 `null`
- 이유 = spec은 `quantity`를 정수 필수로 적음
- 근거 응답 캡처 `capture-coupons.json` 2026-12-03
- 근거 spec `openapi-coupons.yaml` 12-01의 `Coupon`
- 근거 그림 img/coupon-list/question-b4.png. B4 자리. 쿠폰 표 사용 현황 칸
- 그동안 A. 총 발급 수량이 없음 = 제한 없는 쿠폰. 막는 것 없음
- 고칠 자리 @table (값을 정한 줄), @copy, @rules, @build-table

### @status-default (나)

상태 선택 기본값을 진행 중으로 바꾸나요?

- A 추천. 12-04 답대로 전체 유지 → 없음
- B. Figma 12-08 메모의 진행 중 → 기본값 하나
- 지금 = 본문의 기본값은 전체
- 이유 = 사용자 답이 먼저. 바꿀 근거는 Figma 메모뿐
- 근거 앞선 답 @expired-in-list
- 근거 Figma 12-08 메모 20:119
- 근거 변경 요청서 261208-figma
- 그동안 A. 12-04 답대로 전체 유지. 막는 것 없음
- 고칠 자리 @filter (값을 정한 줄), @state

## 정한 것

### @expired-in-list 2026-12-04 (기획 답)

만료된 쿠폰을 기본 목록에 보이나요?

- 답 포함. 상태 선택 기본값 = 전체
- 근거 추천대로 답함
- 근거 요약 = 만료 쿠폰은 기본 목록에 포함, 상태 선택으로 거름
- 고친 자리 @filter

## 할 것

### @build-filter 조건 줄

- 결과 CPL-00 묶음 통과
- 확인 `npx playwright test --project=integration --grep 'CPL-00'`
- 알 것 @filter, @perm, @deny, @copy, @state, @reuse, @tree, @tests, @project/roles, @project/navigation,
  @project/lifecycle

| id      | at      | tags          | text                                                       |
| ------- | ------- | ------------- | ---------------------------------------------------------- |
| CPL-001 | @filter | high          | 조회를 누르면 선택한 상태와 검색어로 목록이 갱신된다       |
| CPL-002 | @filter | mid           | 초기화를 누르면 조건이 기본값으로 돌아가고 목록이 갱신된다 |
| CPL-003 | @perm   | mid           | 운영자와 열람자에게는 쿠폰 등록 버튼이 표시되지 않는다     |
| CPL-004 | @perm   | mid, negative | 역할이 없으면 조건 줄이 표시되지 않는다                    |

### @build-table 쿠폰 표와 권한

- 결과 CPL-01 묶음 통과
- 확인 `npx playwright test --project=integration --grep 'CPL-01'`
- 알 것 @table, @states, @perm, @deny, @copy, @errors, @api-list, @fields, @mock, @state, @rules, @reuse, @tree, @tests,
  @project/constraints, @project/roles, @project/errors, @project/lifecycle, @project/navigation, @project/format

| id      | at      | tags           | text                                                               |
| ------- | ------- | -------------- | ------------------------------------------------------------------ |
| CPL-010 | @table  | mid            | 초안과 만료 쿠폰에는 작업 버튼이 표시되지 않는다                   |
| CPL-011 | @states | mid            | 첫 조회 중에는 대기 행 8줄이 표시된다                              |
| CPL-012 | @table  | mid, negative  | 쿠폰이 없으면 안내와 초기화 버튼이 표시된다                        |
| CPL-013 | @perm   | high           | 열람자에게는 작업 열이 표시되지 않는다                             |
| CPL-014 | @perm   | high, negative | 역할이 없으면 표 자리에 권한 없음 안내가 표시되고 조회 요청이 없다 |
| CPL-015 | @table  | low            | 지원하는 가장 좁은 폭에서도 열이 모두 표시된다                     |
| CPL-016 | @table  | mid            | 총 발급 수량이 없는 쿠폰은 사용 현황에 제한 없음이 표시된다        |
| CPL-017 | @errors | mid, negative  | 목록 조회가 403이면 표 자리에 권한 없음 안내가 표시된다            |
| CPL-018 | @errors | mid, negative  | 목록 조회가 500이면 표 자리만 다시 시도가 표시된다                 |

### @link-status 연동

- 결과 상태 변경 endpoint를 `npm run kubb:generate`로 생성. CPL-02 묶음 통과
- 확인 `npx playwright test --project=integration --grep 'CPL-02'`
- 알 것 @table, @copy, @errors, @api-status, @fields, @mock, @rules, @reuse, @tests, @project/constraints,
  @project/errors, @project/format

| id      | at      | tags          | text                                                           |
| ------- | ------- | ------------- | -------------------------------------------------------------- |
| CPL-020 | @table  | high          | 진행 중 쿠폰의 작업을 누르면 상태 칩이 일시 중지로 바뀐다      |
| CPL-021 | @table  | mid           | 일시 중지 쿠폰의 작업을 누르면 상태 칩이 진행 중으로 바뀐다    |
| CPL-022 | @errors | mid, negative | 상태 변경이 409면 목록을 다시 불러오고 그 행이 만료로 표시된다 |
| CPL-023 | @errors | mid, negative | 상태 변경이 403이면 행은 그대로 있고 권한 없음 안내가 표시된다 |
| CPL-024 | @errors | mid, negative | 상태 변경이 500이면 행은 그대로 있고 오류 안내가 표시된다      |

### @verify-e2e 검증

- 결과 e2e. CPL-03 묶음 통과
- 확인 `npx playwright test --project=e2e --grep 'CPL-03'`
- 먼저 @build-table, @link-status
- 알 것 @filter, @perm, @tests, @project/navigation, @project/roles

| id      | at      | tags | text                                                |
| ------- | ------- | ---- | --------------------------------------------------- |
| CPL-030 | @filter | mid  | 쿠폰 등록 버튼을 누르면 쿠폰 등록 화면으로 이동한다 |

### @check-sort 서버 기본 정렬

- 결과 FE 코드 0줄
- 확인 구현 뒤 캡처로 대조
- 먼저 @build-table
- 알 것 @api-list, @fields

### @check-status-response 상태 변경 응답 모양

- 결과 캡처 대조 전
- 확인 BE 확정 뒤 대조
- 알 것 @api-status, @fields

## 알 것

### @filter 조건 줄 (Filter bar)

- 그림 img/coupon-list/figma-filter.png. 조건 줄 Figma 12-08
- 구역 1. 상태, 검색어, 조회와 초기화, 쿠폰 등록 버튼
- 조건은 조회 버튼에서만 목록에 반영
- 조건은 주소에 보관
- 1 상태 선택 = 전체, 초안, 진행 중, 일시 중지, 만료
- (가정 @status-default) 1 상태 선택 기본값 = 전체. 앞선 답 @expired-in-list
- 1 상태 선택 Figma = 20:112, 20:119 메모
- 2 검색어 = 쿠폰 코드나 이름의 일부
- 2 검색어 빈 칸 = 조건 없음
- 2 검색어 = 화면 검증 없음
- 2 검색어 Figma = 20:114
- 3 조회 = 주소에 반영 → 목록 조회, 1페이지
- 3 초기화 = 기본 조건으로
- 3 조회, 초기화 Figma = 20:116
- 4 쿠폰 등록 누름 = 등록 화면으로 이동. @project/navigation `goToCouponForm`
- 4 쿠폰 등록 = `admin`만. @deny
- 4 쿠폰 등록 Figma = 20:118
- 흐름 = 입력 중 → 조회 → 주소 조건 → 표 조회
- 흐름 = 입력 중 → 초기화 → 기본 조건 → 표 조회

### @table 쿠폰 표 (Coupons table)

- 그림 img/coupon-list/figma-table.png. 쿠폰 표 Figma 12-08
- 구역 2. 7열, 상태 칩, 페이지, 일시 중지와 재개
- 서버 페이지
- 상태 칩 색으로 상태를 구분
- 작업 열에서 일시 중지와 재개
- 1 열 머리 = 7열. 상태, 쿠폰 코드, 쿠폰명, 할인, 사용 기간, 사용 현황, 작업
- 1 열 머리 = `viewer`는 작업 열 없이 6열
- 1 열 머리 = 지원 폭 전체에서 열이 모두 보임. 지원 폭은 @project/constraints
- 1 열 머리 Figma = 20:131
- 2 상태 칩 = 초안 회색 테두리
- 2 상태 칩 = 진행 중 파랑
- 2 상태 칩 = 일시 중지 주황
- 2 상태 칩 = 만료 회색
- 2 상태 칩 Figma = 20:151, 20:154 일시 중지
- 3 사용 현황 = `사용 수 / 총 발급 수량`
- (가정 @usage-no-limit) 3 사용 현황 = 총 발급 수량이 없으면 `사용 수 / 제한 없음`
- 3 사용 현황 Figma = 20:152
- 4 작업 = 작업 버튼은 상태에 따라 다름. 진행 중 = 일시 중지, 일시 중지 = 재개
- 4 작업 = 초안과 만료는 버튼 없음
- 4 작업 = 누름은 확인 창 없이 바로 요청
- 4 작업 Figma = 20:153
- 5 페이지 = 총 건수 글
- 5 페이지 = 번호 누름은 주소 `page` 반영
- 5 페이지 Figma = 20:170
- 흐름 = 작업 누름 → 상태 변경 요청 → 성공 → 행 칩 갱신
- 흐름 = 상태 변경 요청 → 409 → 목록 다시 조회 → 행 만료 표시

### @states 대기, 빈 값, 실패

- 표만 오류 경계
- 조건 줄은 표가 실패해도 남음
- 조회 실패는 표 자리만 바뀜
- 쿠폰 표 대기 = 대기 행 8줄. CPL-011
- 쿠폰 표 빈 값 = 안내와 초기화 버튼. CPL-012
- 쿠폰 표 실패 = 표 자리만 다시 시도. 코드별 반응은 @errors

### @perm 역할별 권한

- 운영자는 등록 버튼이 없음
- 열람자는 작업 열도 없음
- 역할 정의 = @project/roles

| role     | sees                        | can                              |
| -------- | --------------------------- | -------------------------------- |
| admin    | 쿠폰 표 7열, 쿠폰 등록 버튼 | 조회, 등록 이동, 일시 중지, 재개 |
| operator | 쿠폰 표 7열                 | 조회, 일시 중지, 재개            |
| viewer   | 쿠폰 표 6열. 작업 열 없음   | 조회                             |

### @deny 권한이 없을 때

| at      | who              | then                           | text                       |
| ------- | ---------------- | ------------------------------ | -------------------------- |
| @table  | 역할 없음        | 표 자리에 안내. 조회 호출 없음 | 쿠폰을 볼 권한이 없습니다. |
| @table  | viewer           | 작업 열 숨김                   | -                          |
| @filter | operator, viewer | 쿠폰 등록 버튼 숨김            | -                          |
| @filter | 역할 없음        | 숨김                           | -                          |

### @copy 화면 글

- 조건 줄 검색어 칸 안내 = 코드 또는 이름
- 쿠폰 표 총 건수 = 총 {total}건
- 쿠폰 표 총 발급 수량이 없는 사용 현황 = {사용 수} / 제한 없음
- 쿠폰 표 빈 목록 = 조건에 맞는 쿠폰이 없습니다.
- 쿠폰 표 일시 중지 성공 = 쿠폰을 일시 중지했습니다.
- 쿠폰 표 재개 성공 = 쿠폰을 다시 시작했습니다.
- 오류 글은 @errors, 권한 없음 글은 @deny

### @errors 오류 반응과 글

- GET /api/coupons | 403
  - then = 표 자리에 권한 없음 안내. @deny
  - text = @deny의 글
  - check = CPL-017
- GET /api/coupons | 5xx
  - then = 표 자리만 다시 시도. 조건 줄은 유지
  - text = 쿠폰을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.
  - check = CPL-018
- PATCH /api/coupons/{couponId}/status | 403
  - then = 행은 그대로. 오류 안내
  - text = 상태를 바꿀 권한이 없습니다.
  - check = CPL-023
- PATCH /api/coupons/{couponId}/status | 409 `COUPON_EXPIRED` (FE 제안)
  - then = 목록을 다시 조회. 그 행이 서버 상태인 만료로 바뀜
  - text = 이미 만료된 쿠폰입니다. 목록을 새로 불러왔습니다.
  - check = CPL-022
- PATCH /api/coupons/{couponId}/status | 5xx
  - then = 행은 그대로. 오류 안내
  - text = 상태를 바꾸지 못했습니다. 잠시 뒤 다시 시도해 주세요.
  - check = CPL-024
- 공통 | 401
  - then = @project/errors `handleUnauthorized`의 반응
  - text = @project/errors `handleUnauthorized`의 글
- 공통 | 네트워크 끊김
  - then = @project/errors `copy_network_error_text`의 반응
  - text = @project/errors `copy_network_error_text`의 글

### @scope 범위와 완료 기준

- In = 구역 2개 (조건 줄, 쿠폰 표), 화면 위에서 아래 순서
- In = `admin`, `operator`의 일시 중지와 재개
- Out = 쿠폰 상세, 쿠폰 수정, 쿠폰 삭제, 초안 쿠폰 시작
- Done when = 시나리오 전부 통과
- Done when = 디자이너 승인. Figma 12-08과 화면을 나란히 비교
- Done when = 상태 선택 기본값이 질문 @status-default의 답대로

### @api-list 목록 조회 API

- `GET /api/coupons` = 훅 `useGetCoupons`. 행, 총 건수. 실패는 표 경계로
- `GET /api/coupons` 호출 = 표
- 쿼리 `status` ← 주소
- 쿼리 `keyword` ← 주소
- 쿼리 `page` ← 주소. spec 필수
- 쿼리 `size` = 20 고정
- mock = BE 전 Kubb 생성기 위 상태 섞인 20건. 파일 `mock-coupons.ts`

### @api-status 상태 변경 API

- (가정 BE spec 대기) `PATCH /api/coupons/{couponId}/status` = 훅 `usePatchCouponStatus`. 일시 중지, 재개
- spec 없음. FE 제안. BE 확정 전
- `PATCH` 호출 = 작업 버튼
- 본문 `status` ← 누른 작업 (`paused`, `active`)
- 응답 200, 갱신한 쿠폰
- 만료된 쿠폰이면 409 `COUPON_EXPIRED`
- Fallback = mock이 제안을 따름
- mock = FE 제안 위 200과 갱신한 쿠폰. 파일 `mock-coupon-status.ts`

### @fields 응답 필드

- startDate, endDate
  - shape = `2026-12-01`
  - seen = 캡처 `capture-coupons.json` 2026-12-03
- status
  - shape = `draft`, `active`, `paused`, `expired`
  - seen = 캡처 `capture-coupons.json` 2026-12-03. 4값 전부
- usedCount
  - shape = 정수
  - seen = 캡처 `capture-coupons.json` 2026-12-03
- quantity
  - shape = 정수. `null` 1건
  - seen = 캡처 `capture-coupons.json` 2026-12-03. spec은 정수 필수 → 질문 @usage-no-limit
- 상태 변경 응답
  - shape = `Coupon`
  - seen = 캡처 대조 전. FE 제안. 단계 @check-status-response

### @mock mock 경우

| case              | api                            | override                     | check   |
| ----------------- | ------------------------------ | ---------------------------- | ------- |
| 쿠폰 없음         | /api/coupons                   | `items` = `[]`               | CPL-012 |
| 총 발급 수량 없음 | /api/coupons                   | `items[0].quantity` = `null` | CPL-016 |
| 조회 403          | /api/coupons                   | 403                          | CPL-017 |
| 조회 500          | /api/coupons                   | 500                          | CPL-018 |
| 중지 중 만료      | /api/coupons/{couponId}/status | 409 `COUPON_EXPIRED`         | CPL-022 |
| 중지 403          | /api/coupons/{couponId}/status | 403                          | CPL-023 |
| 중지 500          | /api/coupons/{couponId}/status | 500                          | CPL-024 |

### @state 주소 상태 키

- `status` 기본 = 없음 (전체). 바꾸는 것 = 조회, 초기화, 저장 뒤 이동(저장한 상태)
- `keyword` 기본 = 빈 값. 바꾸는 것 = 조회, 초기화, 저장 뒤 이동(비움)
- `page` 기본 = 1. 바꾸는 것 = 페이지 번호, 조회, 초기화, 저장 뒤 이동(1)
- `status` 값 = @project/lifecycle의 쿠폰 상태
- 세 키는 주소에 둠. 결정 @project/list-state-in-url
- 저장 뒤 이동 = @project/navigation `afterCouponSaved`

### @rules 표기와 동작 규칙

- 사용 기간 = `YYYY-MM-DD ~ YYYY-MM-DD`. @project/format `formatDate`. 코드 `formatDate`
- 할인 정액 = 숫자와 `원`. @project/format `formatNumber`. 코드 `formatDiscount`
- 할인 정률 = 숫자와 `%`. 코드 `formatDiscount`
- 사용 현황 = `사용 수 / 총 발급 수량`. 숫자는 천 단위 쉼표 (@project/format `formatNumber`). 코드 `formatUsage`
- 사용 현황 = 총 발급 수량이 없으면 `제한 없음`. 질문 @usage-no-limit
- 작업 버튼 = 작업 버튼은 상태에 따라 다름. `active` = 일시 중지, `paused` = 재개, 나머지 = 없음
- 작업 버튼 코드 = `getStatusAction`

### @reuse 이미 있는 부품

- 쿠폰 표의 표, 페이지 = `ui/table`, `ui/pagination`
- 쿠폰 표의 상태 칩 = `ui/chip`
- 조건 줄의 조건 칸 = `ui/select`, `ui/text-field`
- 쿠폰 표의 성공 글 = `ui/toast`

### @tree 파일 구조

- 폴더 = `src/page/coupons/`
- `coupons-page.tsx` = 진입. 표 경계
- `filter-bar.tsx` = 조건 줄
- `coupons-table.tsx` = 표, 페이지, 작업

### @tests 시나리오 규약과 테스트 파일

- 시나리오 = 구현 전에 적는 완료 기준
- 테스트 제목 = `[ID] 문장` 그대로
- ID 십의 자리 = 단계 묶음. 00 = @build-filter, 01 = @build-table, 02 = @link-status, 03 = @verify-e2e
- 1.1 coupon-list.integration = `test/1-coupon-list/1.1-coupon-list.integration.spec.ts`
- 1.1 시나리오 = 단계 @build-filter, @build-table, @link-status의 것 전부. layer integration
- 1.2 coupon-list.e2e = `test/1-coupon-list/1.2-coupon-list.e2e.spec.ts`
- 1.2 시나리오 = 단계 @verify-e2e의 것 전부. layer e2e
