# 쿠폰 등록 (coupon-form)

경로 `coupons/new`. design. 작성 2026-12-02, 수정 2026-12-09

- 쿠폰 한 건을 입력하는 폼
- 초안 저장과 등록 두 버튼
- `admin`만 접근
- 저장에 성공하면 쿠폰 목록으로 이동

## 기준 자료

- 자료마다 무엇의 기준인지 = @project/materials
- figma = Figma 12-08 (2026-12-08). 파일 10-02 쿠폰 등록.svg (대체 그림)
- note-1201 = 전달문 12-01 (2026-12-01). 파일 delivery-note-1201.md
- note-1208 = 전달문 12-08 (2026-12-08). 파일 delivery-note-1208.md. 이 판의 내용은 Figma 12-08 수정 네 가지
- spec = spec (2026-12-01, 커밋 b7c41d9e). 파일 openapi-coupons.yaml
- capture = 응답 캡처 (2026-12-03). 파일 capture-coupons.json

자료끼리 어긋난 것

- 정률 할인 상한 → spec (입력 규칙). 전달문과 달라 질문 @percent-max
  - 전달문 = 100%
  - spec = 90
- 수량 칸 이름 → Figma (문구)
  - 전달문 = 발급 수량
  - Figma = 총 발급 수량
  - spec = `quantity`
- 1280px 미만 배치 → 전달문 (Figma에 없음)
  - 전달문 = 칸마다 한 줄
  - Figma = 1280px 프레임만
- 버튼 → 확정
  - 전달문 = 취소, 초안 저장, 등록
  - Figma = 같은 3개
  - spec `status` = `draft`, `active`

그림 다시 찍기

- `node script/blueprint/figma-capture.mjs img/coupon-form/figma-fields.png 30:100 30:111 30:112 30:113 30:114 30:115 30:116`
- `node script/blueprint/figma-capture.mjs img/coupon-form/figma-actions.png 30:100 30:121 30:122 30:123`

## 물을 것

### @percent-max (기획)

정률 할인의 상한은 몇 퍼센트인가요?

- A 추천. 90%. spec의 `discountValue` 설명 → 상한 값 하나
- B. 100%. 전달문 12-01의 값. spec 변경은 BE에 요청 → 상한 값 하나. BE 요청 한 건
- 지금 = 상한 90. A대로 설계
- 이유 = 두 근거 자료의 값이 다름. 입력 규칙의 기준 = spec. @project/materials
- 근거 전달문 12-01 등록
- 근거 spec `openapi-coupons.yaml` 12-01의 `discountValue` 설명
- 그동안 A. 90%. spec의 `discountValue` 설명. 막는 것 없음
- 고칠 자리 @validation (값을 정한 줄), @inputs, @project/material-rules, @build-validation

## 정한 것

### @code-uppercase 2026-12-03

쿠폰 코드 = 입력 중 대문자로 바꿈, 소문자를 오류로 거절하지 않음

- 소문자로 입력한 쿠폰 코드의 처리. 입력 중 대문자로 바꿔 표시. 형식 오류는 그 밖의 글자에만

### @type-change-clears-value 2026-12-09

할인 방식 변경 = 입력해 둔 할인 값을 비움

- 할인 방식을 바꿀 때 입력해 둔 할인 값의 처리. 비움. 정액과 정률의 입력 범위가 달라 옛 값이 오류가 되기 때문

## 할 것

### @build-form 입력 칸, 버튼, 권한

- 결과 CPF-00 묶음 통과
- 확인 `npx playwright test --project=integration --grep 'CPF-00'`
- 알 것 @inputs, @actions, @states, @perm, @deny, @responsive, @api-save, @copy, @state, @rules, @reuse, @tree, @tests,
  @project/roles, @project/format, @project/navigation, @project/constraints

| id      | at          | tags           | text                                                                       |
| ------- | ----------- | -------------- | -------------------------------------------------------------------------- |
| CPF-001 | @inputs     | mid            | 할인 방식을 정률로 바꾸면 할인 값 단위가 %로 바뀌고 값이 비워진다          |
| CPF-002 | @inputs     | low            | 소문자로 입력한 쿠폰 코드가 대문자로 표시된다                              |
| CPF-003 | @actions    | high           | 등록을 누르면 active 상태로 요청한다                                       |
| CPF-004 | @actions    | mid            | 초안 저장을 누르면 draft 상태로 요청한다                                   |
| CPF-005 | @responsive | low            | 폭이 1280px 이상이면 할인 방식과 할인 값이 한 줄에 표시된다                |
| CPF-006 | @responsive | low            | 폭이 1280px 미만이면 입력 칸이 한 줄에 하나씩 표시된다                     |
| CPF-007 | @states     | mid            | 제출 중에는 두 저장 버튼이 비활성이다                                      |
| CPF-008 | @perm       | high, negative | 운영자, 열람자, 역할 없음 사용자에게는 폼 자리에 권한 없음 안내가 표시된다 |
| CPF-009 | @perm       | mid, negative  | 운영자, 열람자, 역할 없음 사용자에게는 취소와 저장 버튼이 표시되지 않는다  |

### @build-validation 입력 칸 검증 규칙

- 결과 CPF-01 묶음 통과
- 확인 `npx playwright test --project=integration --grep 'CPF-01'`
- 알 것 @inputs, @validation, @copy, @state, @rules, @reuse, @tree, @tests, @project/format

| id      | at          | tags          | text                                                               |
| ------- | ----------- | ------------- | ------------------------------------------------------------------ |
| CPF-010 | @validation | mid, negative | 쿠폰 코드가 비어 있으면 제출할 때 오류 글이 표시된다               |
| CPF-011 | @validation | mid, negative | 쿠폰 코드가 형식에 맞지 않으면 포커스를 옮길 때 오류 글이 표시된다 |
| CPF-012 | @validation | mid, negative | 쿠폰 이름이 비어 있으면 제출할 때 오류 글이 표시된다               |
| CPF-013 | @validation | mid, negative | 쿠폰 이름이 40자를 넘으면 입력하는 동안 오류 글이 표시된다         |
| CPF-014 | @validation | mid, negative | 정액 할인 값이 범위를 벗어나면 포커스를 옮길 때 오류 글이 표시된다 |
| CPF-015 | @validation | mid, negative | 정률 할인 값이 상한을 넘으면 포커스를 옮길 때 오류 글이 표시된다   |
| CPF-016 | @validation | mid, negative | 시작일이 종료일보다 늦으면 포커스를 옮길 때 오류 글이 표시된다     |
| CPF-017 | @validation | mid, negative | 총 발급 수량이 범위를 벗어나면 포커스를 옮길 때 오류 글이 표시된다 |

### @build-errors 제출 오류

- 결과 CPF-02 묶음 통과
- 확인 `npx playwright test --project=integration --grep 'CPF-02'`
- 알 것 @errors, @deny, @perm, @api-save, @fields, @mock, @copy, @actions, @states, @reuse, @tree, @tests,
  @project/errors, @project/navigation, @project/roles

| id      | at      | tags           | text                                                                    |
| ------- | ------- | -------------- | ----------------------------------------------------------------------- |
| CPF-020 | @errors | high, negative | 저장이 409면 쿠폰 코드 칸에 중복 오류가 표시되고 다른 입력값은 유지된다 |
| CPF-021 | @errors | mid, negative  | 저장이 400이면 오류 응답의 칸에 서버 글이 표시된다                      |
| CPF-022 | @errors | mid, negative  | 저장이 403이면 폼 자리에 권한 없음 안내가 표시된다                      |
| CPF-023 | @errors | mid, negative  | 저장이 500이면 입력값이 유지되고 오류 안내가 표시된다                   |

### @verify-e2e 검증

- 결과 e2e. CPF-03 묶음 통과
- 확인 `npx playwright test --project=e2e --grep 'CPF-03'`
- 먼저 @build-validation, @build-errors
- 알 것 @actions, @api-save, @copy, @tests, @project/navigation

| id      | at       | tags | text                                                      |
| ------- | -------- | ---- | --------------------------------------------------------- |
| CPF-030 | @actions | high | 등록에 성공하면 쿠폰 목록으로 이동하고 성공 글이 표시된다 |
| CPF-031 | @actions | mid  | 취소를 누르면 보던 조건 그대로 쿠폰 목록으로 돌아간다     |

### @check-save-response 저장 응답 모양

- 결과 캡처 대조 전
- 확인 BE 환경 연결 뒤 대조
- 알 것 @api-save, @fields

## 알 것

### @inputs 입력 구역 (Coupon fields)

- 그림 img/coupon-form/figma-fields.png. 입력 칸 Figma 12-08
- 구역 1. 입력 칸 6개. 할인 방식에 따라 할인 값의 단위가 바뀜
- 정액과 정률은 할인 값의 단위만 바꿈
- 1 쿠폰 코드 = 입력 중 소문자를 대문자로 바꿈. @code-uppercase
- 1 쿠폰 코드 = 검증은 @validation
- 1 쿠폰 코드 Figma = 30:111
- 2 쿠폰 이름 = 한 줄 글
- 2 쿠폰 이름 = 목록 `쿠폰명` 열에 표시
- 2 쿠폰 이름 Figma = 30:112
- 3 할인 방식 = 정액, 정률 중 하나
- 3 할인 방식 기본값 = 정액
- 3 할인 방식 Figma = 30:113
- 4 할인 값 단위 = 정액 `원`, 정률 `%`
- 4 할인 값 = 방식을 바꾸면 값을 비움. @type-change-clears-value
- 4 할인 값 Figma = 30:114
- 5 사용 기간 = 시작일, 종료일 두 칸
- 5 사용 기간 = 표기는 @project/format `formatDate`
- 5 사용 기간 Figma = 30:115
- 6 총 발급 수량 = 정수. 단위 `개`
- 6 총 발급 수량 = 표기는 @project/format `formatNumber`
- 6 총 발급 수량 Figma = 30:116

### @actions 버튼 줄 (Form actions)

- 그림 img/coupon-form/figma-actions.png. 버튼 줄 Figma 12-08
- 구역 2. 취소, 초안 저장, 등록
- 버튼 3개
- 두 저장 버튼은 요청의 `status` 값만 다름
- 1 취소 누름 = 목록으로 돌아오기. @project/navigation `backToCouponList`
- 1 취소 = 입력값은 버림
- 1 취소 Figma = 30:121
- 2 초안 저장 누름 = 검증 통과 때 `status` = `draft`로 요청
- 2 초안 저장 Figma = 30:122
- 3 등록 누름 = 검증 통과 때 `status` = `active`로 요청
- 3 등록 Figma = 30:123
- 흐름 = 입력 중 → 제출 → 검증 → 저장 요청 → 목록 이동

### @states 대기, 빈 값, 실패

- 제출 중과 실패만 있음
- 입력 칸에는 빈 값 상태가 없음
- 버튼 줄 대기 = 제출 중 두 저장 버튼 비활성. CPF-007
- 버튼 줄 실패 = 입력값 유지. 코드별 반응은 @errors

### @perm 역할별 권한

- 관리자만 폼을 봄
- 역할 정의 = @project/roles

| role             | sees    | can                   |
| ---------------- | ------- | --------------------- |
| admin            | 등록 폼 | 입력, 초안 저장, 등록 |
| operator, viewer | 폼 없음 | 목록으로 돌아가기     |

### @deny 권한이 없을 때

| at       | who                         | then                                     | text                           |
| -------- | --------------------------- | ---------------------------------------- | ------------------------------ |
| @inputs  | operator, viewer, 역할 없음 | 폼 자리에 안내와 목록 링크. 입력 칸 없음 | 쿠폰을 등록할 권한이 없습니다. |
| @actions | operator, viewer, 역할 없음 | 숨김                                     | -                              |

### @responsive 폭별 배치 (Responsive)

- 1280px 아래에서 칸 배치만 바뀜
- 지원 폭 = @project/constraints

| width                   | region  | change                                               |
| ----------------------- | ------- | ---------------------------------------------------- |
| 1280px 이상             | @inputs | 할인 방식과 할인 값이 한 줄, 시작일과 종료일이 한 줄 |
| 1024px 이상 1280px 미만 | @inputs | 칸마다 한 줄                                         |

### @validation 입력 검증 (Validation)

- 입력 칸 5개에 규칙 8개
- 서버 400, 409는 @errors
- (가정 @percent-max) 정률 상한 = 90

- 쿠폰 코드 | 필수
  - when = 제출
  - message = 쿠폰 코드를 입력해 주세요.
  - check = CPF-010
- 쿠폰 코드 | 영문 대문자, 숫자, 하이픈 4~20자
  - when = 포커스 이탈
  - message = 쿠폰 코드는 영문 대문자, 숫자, 하이픈으로 4자에서 20자까지 입력할 수 있습니다.
  - check = CPF-011
- 쿠폰 이름 | 필수
  - when = 제출
  - message = 쿠폰 이름을 입력해 주세요.
  - check = CPF-012
- 쿠폰 이름 | 40자 이하
  - when = 입력 중
  - message = 쿠폰 이름은 40자까지 입력할 수 있습니다.
  - check = CPF-013
- 할인 값 | 정액이면 100원 단위로 100 이상 1,000,000 이하
  - when = 포커스 이탈
  - message = 정액은 100원 단위로 100원에서 1,000,000원까지 입력할 수 있습니다.
  - check = CPF-014
- 할인 값 | 정률이면 1 이상 90 이하 정수
  - when = 포커스 이탈
  - message = 정률은 1%에서 90%까지 입력할 수 있습니다.
  - check = CPF-015
- 사용 기간 | 시작일이 종료일보다 늦지 않음
  - when = 포커스 이탈
  - message = 시작일은 종료일보다 늦을 수 없습니다.
  - check = CPF-016
- 총 발급 수량 | 1 이상 100,000 이하 정수
  - when = 포커스 이탈
  - message = 총 발급 수량은 1개에서 100,000개까지 입력할 수 있습니다.
  - check = CPF-017

### @copy 화면 글

- 입력 구역 쿠폰 코드 안내 = 영문 대문자, 숫자, 하이픈 4~20자
- 입력 구역 쿠폰 코드 입력 전 = 예: WELCOME-2026
- 입력 구역 쿠폰 이름 입력 전 = 쿠폰 이름
- 입력 구역 시작일, 종료일 입력 전 = 시작일, 종료일
- 버튼 줄 등록 성공 = 쿠폰을 등록했습니다.
- 버튼 줄 초안 저장 성공 = 쿠폰을 초안으로 저장했습니다.
- 오류 글은 @errors, 검증 글은 @validation, 권한 없음 글은 @deny

### @errors 오류 반응과 글

- 등록 실패는 입력값을 지우지 않음

- POST /api/coupons | 400 `COUPON_INVALID_FIELD`
  - then = 오류 응답의 `field` 칸에 서버 글을 표시하고 그 칸에 포커스
  - text = 서버 `message` 그대로
  - check = CPF-021
- POST /api/coupons | 403
  - then = 폼 자리에 권한 없음 안내. @deny
  - text = @deny의 글
  - check = CPF-022
- POST /api/coupons | 409 `COUPON_CODE_DUPLICATED`
  - then = 쿠폰 코드 칸에 오류 표시, 포커스 이동. 다른 칸 값은 유지
  - text = 이미 사용 중인 쿠폰 코드입니다. 다른 코드를 입력해 주세요.
  - check = CPF-020
- POST /api/coupons | 5xx
  - then = 폼 위에 오류 안내. 저장 버튼을 다시 누르면 같은 요청
  - text = 쿠폰을 저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요.
  - check = CPF-023
- 공통 | 401
  - then = @project/errors `handleUnauthorized`의 반응
  - text = @project/errors `handleUnauthorized`의 글
- 공통 | 네트워크 끊김
  - then = @project/errors `copy_network_error_text`의 반응
  - text = @project/errors `copy_network_error_text`의 글

### @scope 범위와 완료 기준

- In = 구역 2개 (입력 구역, 버튼 줄), 화면 위에서 아래 순서
- In = `admin`만
- Out = 쿠폰 수정, 초안 쿠폰 시작, 등록 전 미리보기
- Done when = 시나리오 전부 통과
- Done when = 디자이너 승인. Figma 12-08과 화면을 1280px에서 나란히 비교
- Done when = 좁은 폭은 @responsive 표대로
- Done when = 정률 상한이 질문 @percent-max의 답대로

### @api-save 저장 API

- `POST /api/coupons` = 훅 `usePostCoupon`. 초안 저장, 등록. 성공 = @project/navigation `afterCouponSaved`
- `POST` 호출 = 저장 버튼
- 본문 `code` ← 쿠폰 코드
- 본문 `name` ← 쿠폰 이름
- 본문 `discountType` ← 할인 방식
- 본문 `discountValue` ← 할인 값
- 본문 `startDate`, `endDate` ← 사용 기간
- 본문 `quantity` ← 총 발급 수량
- 본문 `status` ← 누른 버튼
- mock = BE 전 Kubb 생성기 위 201 한 건. 파일 `mock-coupon-create.ts`

### @fields 응답 필드

| name               | shape                          | seen                                                         |
| ------------------ | ------------------------------ | ------------------------------------------------------------ |
| startDate, endDate | `2026-12-01`                   | 캡처 `capture-coupons.json` 2026-12-03 목록 응답             |
| discountValue      | 정수. 정률 상한 = @percent-max | 캡처 `capture-coupons.json` 2026-12-03. 상한은 캡처에 없음   |
| 저장 응답          | `Coupon`                       | 캡처 대조 전. 저장 응답 캡처 없음. 단계 @check-save-response |

### @mock mock 경우

| case           | api               | override                                        | check   |
| -------------- | ----------------- | ----------------------------------------------- | ------- |
| 코드 중복      | POST /api/coupons | 409 `COUPON_CODE_DUPLICATED`                    | CPF-020 |
| 서버 검증 실패 | POST /api/coupons | 400 `COUPON_INVALID_FIELD`, `field` = `endDate` | CPF-021 |
| 권한 없음      | POST /api/coupons | 403                                             | CPF-022 |
| 저장 500       | POST /api/coupons | 500                                             | CPF-023 |

### @state 폼 상태 키

- `discountType` 기본 = `fixed`. 바꾸는 것 = 할인 방식 선택. 바뀌면 `discountValue`를 비움. @type-change-clears-value
- 입력값 = 폼 지역. 주소에 두지 않음

### @rules 표기와 동작 규칙

- 코드 변환 = 입력 중 소문자를 대문자로 바꿈. @code-uppercase. 코드 `toCouponCode`
- 저장 상태 = 초안 저장은 `draft`, 등록은 `active`. 코드 `getSaveStatus`
- 할인 값 단위 = `fixed`는 `원`, `percent`는 `%`. 코드 `getDiscountUnit`

### @reuse 이미 있는 부품

- 입력 구역의 입력 칸 = `ui/text-field`, `ui/radio-group`, `ui/date-field`
- 버튼 줄의 버튼, 성공 글 = `ui/button`, `ui/toast`

### @tree 파일 구조

- 폴더 = `src/page/coupon-new/`
- `coupon-new-page.tsx` = 진입. 폼 조립. 권한 없음 안내
- `coupon-fields.tsx` = 입력 칸 6개
- `form-actions.tsx` = 취소, 초안 저장, 등록

### @tests 시나리오 규약과 테스트 파일

- 시나리오 = 구현 전에 적는 완료 기준
- 테스트 제목 = `[ID] 문장` 그대로
- ID 십의 자리 = 단계 묶음. 00 = @build-form, 01 = @build-validation, 02 = @build-errors, 03 = @verify-e2e
- 2.1 coupon-form.integration = `test/2-coupon-form/2.1-coupon-form.integration.spec.ts`
- 2.1 시나리오 = 단계 @build-form, @build-validation, @build-errors의 것 전부. layer integration
- 2.2 coupon-form.e2e = `test/2-coupon-form/2.2-coupon-form.e2e.spec.ts`
- 2.2 시나리오 = 단계 @verify-e2e의 것 전부. layer e2e
