미결 질의는 모두 Fallback이 있어 질의로 차단되는 단계는 없습니다. 3단계는 BE의 상태 변경 endpoint 확정을 기다립니다.

**구현 단계**

| 단계 | 작업 | 선행 단계 | 상태 |
| --- | --- | --- | --- |
| 1 | 조건 줄 | - | Ready |
| 2 | 쿠폰 표와 권한 | - | Ready |
| 3 | 연동. 상태 변경 endpoint를 `npm run kubb:generate`로 생성 | - | Waiting on BE |
| 4 | 검증. e2e | 2, 3 | Blocked |

### Follow-up

**구현 후 확인 사항**

| 확인 항목 | 현재 상태 | 확인 시점 |
| --- | --- | --- |
| 서버 기본 정렬 | FE 코드 없이 서버에서 결정 | 2단계 구현 후. 응답 캡처와 대조 |
| 상태 변경 응답의 형식 | 응답 캡처와 대조 전 | BE 확정 후. 응답 캡처와 대조 |

### Expected from BE

**상태 변경 endpoint 제안**

| 항목 | 내용 |
| --- | --- |
| Endpoint | `PATCH /api/coupons/{couponId}/status` |
| 요청 본문 | `status` = `paused` 또는 `active` |
| 응답 | 200, 갱신한 쿠폰 |
| Fallback | mock에 이 제안 적용 |
