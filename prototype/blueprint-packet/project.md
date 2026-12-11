# 관리자 콘솔 쿠폰 관리 (project)

작성 2026-12-02

- 화면 둘. 둘 다 설계 중

## 화면

- coupon-list.md = 쿠폰 목록. 경로 `coupons`
- coupon-form.md = 쿠폰 등록. 경로 `coupons/new`

## 물을 것

없음

## 정한 것

### @list-state-in-url 2026-12-02

목록 조건 = 주소에 보관, 화면 상태 아님

- 목록 조건(상태, 검색어, 페이지)의 자리. 주소 `status`, `keyword`, `page`. 새로고침과 뒤로 가기에서 복원

## 알 것

### @routes 라우트 (Routes)

- 파일 = `src/routes.tsx`
- `admin/` 아래 `RootFrame` = 인증, 공통 틀
- `RootFrame` 아래 `coupons` = 쿠폰 목록
- `coupons` 아래 `new` = 쿠폰 등록
- 목록과 등록 사이 이동 약속 = @navigation
- 로그인 만료 = @errors

### @roles 역할 (Roles)

- 프로젝트 역할 3개. 이름과 코드는 여기서만 정함
- 화면별 권한 = 각 화면 묶음의 권한 블록

| role   | who                        | code       |
| ------ | -------------------------- | ---------- |
| 관리자 | 쿠폰 등록, 일시 중지, 재개 | `admin`    |
| 운영자 | 쿠폰 조회, 일시 중지, 재개 | `operator` |
| 열람자 | 쿠폰 조회만                | `viewer`   |

### @glossary 용어 (Glossary)

- 도메인 말의 뜻은 여기서만 정함
- 화면 묶음은 가리키기만 함

| term         | meaning                                                   | code           |
| ------------ | --------------------------------------------------------- | -------------- |
| 쿠폰         | 주문 때 고객에게 할인을 주는 코드 한 건                   | `Coupon`       |
| 쿠폰 코드    | 고객이 결제 때 입력하는 글자. 쿠폰마다 하나, 겹치지 않음  | `code`         |
| 쿠폰 상태    | 쿠폰이 어디까지 진행됐는지. 전이는 @lifecycle             | `CouponStatus` |
| 할인 방식    | 정액은 금액만큼, 정률은 비율만큼 깎음                     | `DiscountType` |
| 총 발급 수량 | 쿠폰 하나로 쓸 수 있는 총 횟수. 12-08 전 이름 = 발급 수량 | `quantity`     |
| 사용 현황    | 사용한 횟수와 총 발급 수량                                | `usedCount`    |

### @lifecycle 쿠폰 상태 전이 (Lifecycle)

- 상태 = `draft` 초안, `active` 진행 중, `paused` 일시 중지, `expired` 만료
- `[*]` → `draft` = 초안 저장, `[*]` → `active` = 등록. @coupon-form/actions
- `expired` → `[*]` = 끝
- `draft` → `active` 시작 화면 = 이번 범위 밖. 전이만 적음

| from     | to        | trigger | who                 | source                 |
| -------- | --------- | ------- | ------------------- | ---------------------- |
| `draft`  | `active`  | 시작    | `admin`             | 전달문 12-01 쿠폰 상태 |
| `active` | `paused`  | 중지    | `admin`, `operator` | 전달문 12-01 쿠폰 상태 |
| `paused` | `active`  | 재개    | `admin`, `operator` | 전달문 12-01 쿠폰 상태 |
| `draft`  | `expired` | 종료    | 시스템              | 전달문 12-01 쿠폰 상태 |
| `active` | `expired` | 종료    | 시스템              | 전달문 12-01 쿠폰 상태 |
| `paused` | `expired` | 종료    | 시스템              | 전달문 12-01 쿠폰 상태 |

### @constraints 제약 (Constraints)

- 설계가 전제하는 제약. 수치와 대상으로 적음

| item        | constraint                                 | affects   | source            |
| ----------- | ------------------------------------------ | --------- | ----------------- |
| 데이터 규모 | 쿠폰 5만 건. 목록은 서버 페이지만          | 쿠폰 목록 | 전달문 12-01 환경 |
| 브라우저    | Chrome 120 이상, Edge 120 이상             | 모든 화면 | 전달문 12-01 환경 |
| 폭          | 1024px 이상만 지원                         | 모든 화면 | 전달문 12-01 환경 |
| 성능        | 목록 첫 표시 1초 이내. 한 페이지 20건 기준 | 쿠폰 목록 | 전달문 12-01 환경 |

### @data-api 데이터와 API (Data and API)

- spec `openapi-coupons.yaml` 12-01, 커밋 `b7c41d9e`, `npm run kubb:generate`
- 응답 캡처 `capture-coupons.json` 12-03, BE dev server. 필드 값과 모양의 확인 자료
- 앱이 부르는 endpoint 3. spec에 있는 것 2, 없는 것 1
- spec에 없는 것 = 쿠폰 상태 변경 `PATCH /api/coupons/{couponId}/status`
- 상태 변경 endpoint 모양은 FE 제안. BE 확정 전. @coupon-list/api-status
- spec과 캡처가 다른 필드 = `quantity`. @coupon-list/usage-no-limit

### @tests-layout 테스트 폴더 (Tests)

- `test/1-coupon-list/` = 쿠폰 목록. integration, e2e
- `test/2-coupon-form/` = 쿠폰 등록. integration, e2e

### @materials 근거 자료의 몫 (Materials)

- 근거 자료 4종. 항목마다 기준이 다르면 아래에서 정함

- Figma 12-08
  - truth for = 모양, 배치, 문구, 색, 표기
  - where = 구역 블록, 그림
- 전달문 12-01, 12-08
  - truth for = 기능 범위, 지원 환경, 데이터 규모. Figma에 없는 문구
  - where = `scope`, `copy` 블록, @constraints
- `openapi-coupons.yaml` 12-01
  - truth for = endpoint, 필드 이름과 타입, 입력 규칙
  - where = `api-*`, `fields`, `validation` 블록
- 응답 캡처 `capture-coupons.json` 12-03
  - truth for = 실제 값, 응답 모양
  - where = `api-*`, `fields` 블록

### @material-rules 근거 자료가 다를 때

- 전달문 = 근거. 가리키는 근거 자료가 있으면 그 자료로 확정
- 사용자가 정한 것 = 자동으로 안 뒤집음. 새 근거와 어긋나면 다시 묻는 질문으로
- 다시 묻는 예 = @coupon-list/expired-in-list의 답과 Figma 12-08 메모가 다름 → @coupon-list/status-default
- 열 순서, 열 머리 글 = Figma (배치, 문구)
- 안쪽 간격 = 프로젝트 기본값
- 정률 할인 상한 = spec (입력 규칙) 90. 전달문 100과 다름 → @coupon-form/percent-max
- 총 발급 수량 = spec 정수, 캡처 `null` 1건 → @coupon-list/usage-no-limit
- 상태 변경 endpoint = spec에 없음 → mock

### @conventions 규약 (Conventions)

- `convention-blueprint`, `convention-react`, `convention-css`, `convention-typescript`, `convention-testing`
- 예외 없음

### @navigation 공통 이동 (Navigation)

- 쓰는 화면 = 쿠폰 목록, 쿠폰 등록
- 등록으로 가고 목록으로 돌아오는 약속

- 등록으로 이동
  - rule = 목록의 쿠폰 등록 버튼 → `coupons/new`. `admin`만
  - code = `goToCouponForm`
- 목록으로 돌아오기
  - rule = 취소와 브라우저 뒤로 → 보던 목록 그대로. 조건과 페이지는 주소에 있음 (@list-state-in-url)
  - code = `backToCouponList`
- 저장 뒤 이동
  - rule = 목록으로. 상태 = 저장한 상태, 검색어 없음, 1페이지. 성공 글은 목록에서 표시
  - code = `afterCouponSaved`

### @errors 공통 오류 (Errors)

- 쓰는 화면 = 모든 화면
- 로그인 만료, 네트워크 끊김의 반응과 글

- 로그인 만료
  - rule = 로그인 화면으로 이동. 이동 전 주소를 돌아올 곳으로 보관. 글 = 기존 콘솔의 공통 문구. 전달문 12-01 환경
  - code = `handleUnauthorized`
- 네트워크 끊김
  - rule = 요청한 구역 자리에서 다시 시도. 입력한 값은 그대로. 글 = 기존 콘솔의 공통 문구. 전달문 12-01 환경
  - code = `copy_network_error_text`

### @format 공통 표기 (Format)

- 쓰는 화면 = 쿠폰 목록, 쿠폰 등록
- 날짜와 숫자 표기

| what        | rule                                                      | code           |
| ----------- | --------------------------------------------------------- | -------------- |
| 날짜        | `YYYY-MM-DD` 하나. 기간은 `시작일 ~ 종료일`               | `formatDate`   |
| 숫자와 단위 | 천 단위 쉼표. 단위는 숫자 뒤에 붙임. 예 = 12,000원, 100개 | `formatNumber` |
