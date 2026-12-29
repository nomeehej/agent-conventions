**단계별 검사 명령**

| 단계 | 검사 명령 |
| --- | --- |
| 2 | `npx playwright test --project=integration --grep 'CPL-01'` |

**상태별 화면**

| 구역 | 상태 | 화면 | 검사 |
| --- | --- | --- | --- |
| [Coupons table](#coupons-table) | 대기 | 대기 행 8줄 | CPL-011 |
| [Coupons table](#coupons-table) | 빈 값 | 안내와 초기화 버튼 | CPL-012 |
| [Coupons table](#coupons-table) | 실패 | 표 자리만 다시 시도. 코드별 반응은 [Errors](#errors) | - |

**mock 사례**

| 사례 | API | 변경 값 | 검사 |
| --- | --- | --- | --- |
| 쿠폰 없음 | `/api/coupons` | `items` = `[]` | CPL-012 |
| 중지 중 만료 | `/api/coupons/{couponId}/status` | 409 `COUPON_EXPIRED` | CPL-022 |

**`test/1-coupon-list/1.1-coupon-list.integration.spec.ts` 시나리오**

| ID | 구역 | 태그 | 시나리오 |
| --- | --- | --- | --- |
| CPL-011 | [Coupons table](#coupons-table) | mid | 첫 조회 중에는 대기 행 8줄이 표시됩니다 |
| CPL-012 | [Coupons table](#coupons-table) | mid, negative | 쿠폰이 없으면 안내와 초기화 버튼이 표시됩니다 |
| CPL-022 | [Errors](#errors) | mid, negative | 상태 변경이 409면 목록을 다시 불러오고 그 행이 만료로 표시됩니다 |
