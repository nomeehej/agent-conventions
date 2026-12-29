이 절은 구현 단계와 각 단계의 상태를 적습니다. 상태 칸의 Ready는 바로 시작할 수 있는 단계이고, Waiting on BE는 BE의 작업을 기다리는 단계입니다. Fallback은 답변이 오기 전까지 적용하는 선택지입니다.

**구현 단계**

| 단계 | 작업 | 선행 단계 | 상태 |
| --- | --- | --- | --- |
| 1 | 조건 줄 | - | Ready |
| 2 | 쿠폰 표와 권한 | - | Ready |
| 3 | 연동. 상태 변경 endpoint를 `npm run kubb:generate`로 생성 | - | Waiting on BE |
| 4 | 검증. e2e | 2, 3 | Blocked |
