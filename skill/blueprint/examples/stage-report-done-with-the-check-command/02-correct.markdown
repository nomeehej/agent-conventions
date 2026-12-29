2단계 쿠폰 표와 권한

- 검사: `npx playwright test --project=integration --grep 'CPL-01'` → 9 passed
- 설계서: `coupon-list.md`의 `Plan` 2단계 = Done
- 새 질의: 일시 중지 성공 문구의 표시 시간 → `coupon-list.md`의 `toast-duration`. 3단계 차단 없음
- 다음: 3단계 연동. 상태 변경 endpoint 대기. 4단계는 3단계 완료 전까지 Blocked

**구현 단계**

| 단계 | 작업 | 선행 단계 | 상태 |
| --- | --- | --- | --- |
| 2 | 쿠폰 표와 권한 | - | Done |
| 4 | 검증. e2e | 2, 3 | Blocked |
