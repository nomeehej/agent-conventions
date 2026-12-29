**구현 단계**

| 단계 | 작업 | 선행 단계 | 상태 |
| --- | --- | --- | --- |
| 1 | 조건 줄 | - | Ready |
| 2 | 쿠폰 표와 권한 | - | Ready |
| 3 | 연동. 상태 변경 endpoint를 `npm run kubb:generate`로 생성 | - | Waiting on BE |
| 4 | 검증. e2e | 2, 3 | Ready |

**질의 정보**

| 항목 | 내용 |
| --- | --- |
| 상태 | Waiting on plan |
| 차단 단계 | 없음 |
