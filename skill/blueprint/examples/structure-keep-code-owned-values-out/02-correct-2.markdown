### Data and API

**mock 응답**

| API | 응답 | 파일 |
| --- | --- | --- |
| `/api/coupons` | BE 전 = Kubb 생성기 기반, 여러 상태를 포함한 20건 | `make-coupons.ts` |

**mock 사례**

| 사례 | API | 변경 값 | 검사 |
| --- | --- | --- | --- |
| 쿠폰 없음 | `/api/coupons` | `items` = `[]` | CPL-012 |
| 총 발급 수량 없음 | `/api/coupons` | `items[0].quantity` = `null` | CPL-016 |
