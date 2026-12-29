**응답 필드**

| 필드 | 형식 | 확인 |
| --- | --- | --- |
| `startDate`, `endDate` | `2026-12-01` | 캡처 `capture-coupons.json` 2026-12-03 |
| `status` | `draft`, `active`, `paused`, `expired` | 캡처 `capture-coupons.json` 2026-12-03 |
|  |  | 4값 전부 |
| `conditions` | 1건 이상 | 캡처 20건 전부. 빈 배열 처리 없음 |
| 상태 변경 응답 | `Coupon` | 캡처 대조 전. FE 제안. [Follow-up](#follow-up) |
