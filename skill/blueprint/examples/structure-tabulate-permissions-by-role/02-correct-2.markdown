### Permissions

**관련 정의**

- 역할의 정의: [project.md Roles](project.md#roles)

**역할별 화면**

| 역할 | 표시 항목 | 가능 동작 |
| --- | --- | --- |
| `admin` | 쿠폰 표 7열, 쿠폰 등록 버튼 | 조회, 등록 이동, 일시 중지, 재개 |
| `operator` | 쿠폰 표 7열 | 조회, 일시 중지, 재개 |
| `viewer` | 쿠폰 표 6열. 작업 열 없음 | 조회 |

**권한 미보유 시 화면**

| 구역 | 대상 | 화면 | 화면 문구 |
| --- | --- | --- | --- |
| [Coupons table](#coupons-table) | 역할 없음 | 표 자리에 안내. 조회 호출 없음 | 쿠폰을 볼 권한이 없습니다. |
| [Coupons table](#coupons-table) | `viewer` | 작업 열 숨김 | - |
| [Filter bar](#filter-bar) | `operator`, `viewer` | 쿠폰 등록 버튼 숨김 | - |
| [Filter bar](#filter-bar) | 역할 없음 | 숨김 | - |
