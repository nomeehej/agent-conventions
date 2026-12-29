2단계는 쿠폰 표를 페이지로 나눌지 이어서 불러올지에 따라 표와 조회 코드가 통째로 달라집니다. Fallback을 두지 않고 [list-paging](#list-paging)의 답변을 기다립니다.

**구현 단계**

| 단계 | 작업 | 선행 단계 | 상태 |
| --- | --- | --- | --- |
| 1 | 조건 줄 | - | Ready |
| 2 | 쿠폰 표와 권한 | - | Blocked |
| 3 | 연동. 상태 변경 endpoint를 `npm run kubb:generate`로 생성 | - | Waiting on BE |
| 4 | 검증. e2e | 2, 3 | Blocked |

**질의 정보**

| 항목 | 내용 |
| --- | --- |
| 상태 | Waiting on plan |
| 차단 단계 | 2 |
