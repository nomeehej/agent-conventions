**구현 단계**

| 단계 | 작업 | 선행 단계 | 상태 | 노드 |
| --- | --- | --- | --- | --- |
| 1 | 조건 줄 | - | Done | CODE-031 |
| 2 | 쿠폰 표와 권한 | - | Ready | CODE-032 |
| 3 | 연동. 상태 변경 endpoint를 `npm run kubb:generate`로 생성 | - | Waiting on BE | CODE-033 |
| 4 | 검증. e2e | 2, 3 | Blocked | CODE-034 |

**단계별 검사 명령**

| 단계 | 검사 명령 |
| --- | --- |
| 1 | `npx playwright test --project=integration --grep 'CPL-00'` |
| 2 | `npx playwright test --project=integration --grep 'CPL-01'` |
| 3 | `npx playwright test --project=integration --grep 'CPL-02'` |
| 4 | `npx playwright test --project=e2e --grep 'CPL-03'` |
