### Errors

**공통 오류**

| 오류 | 반응과 화면 문구의 정의 |
| --- | --- |
| 401 | [project.md Errors](project.md#errors) `handleUnauthorized` |
| 네트워크 오류 | [project.md Errors](project.md#errors) `copy_network_error_text` |

**`GET /api/coupons` 오류**

| 코드 | 반응 | 화면 문구 | 검사 |
| --- | --- | --- | --- |
| 403 | 표 자리에 권한 없음 안내 | [Permissions](#permissions)의 권한 미보유 시 화면 문구 | CPL-017 |
| 5xx | 표 자리만 다시 시도. 조건 줄은 유지 | 쿠폰을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요. | CPL-018 |

**`PATCH /api/coupons/{couponId}/status` 오류**

| 코드 | 반응 | 화면 문구 | 검사 |
| --- | --- | --- | --- |
| 409 `COUPON_EXPIRED` (FE 제안) | 목록 재조회. 해당 행이 서버 상태인 만료로 변경 | 이미 만료된 쿠폰입니다. 목록을 새로 불러왔습니다. | CPL-022 |
