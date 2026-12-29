오류 경계는 쿠폰 표에만 두므로 쿠폰 조회가 실패해도 조건 줄은 유지됩니다.

**상태별 화면**

| 구역 | 상태 | 화면 | 검사 |
| --- | --- | --- | --- |
| [Coupons table](#coupons-table) | 대기 | 대기 행 8줄 | CPL-011 |
| [Coupons table](#coupons-table) | 빈 값 | 안내와 초기화 버튼 | CPL-012 |
| [Coupons table](#coupons-table) | 실패 | 표 자리만 다시 시도. 코드별 반응은 [Errors](#errors) | - |
