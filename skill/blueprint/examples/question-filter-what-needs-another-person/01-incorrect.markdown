질의 [default-sort](#default-sort), [status-values](#status-values), [status-endpoint](#status-endpoint)의 답변 전까지 모든 단계가 차단됩니다.

**구현 단계**

| 단계 | 작업 | 선행 단계 | 상태 |
| --- | --- | --- | --- |
| 1 | 조건 줄 | - | Blocked |
| 2 | 쿠폰 표와 권한 | - | Blocked |
| 3 | 연동 | - | Blocked |
| 4 | 검증. e2e | 2, 3 | Blocked |
