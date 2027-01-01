---
layer: full
readWhen: 질의로 낼지, `Blocked`를 둘지 정할 때
---

# 외부 답변이 필요한 질의 선별

질의는 남의 답이 필요한 것에만 만듭니다.
FE에 영향은 있고 코드가 없으면 `Follow-up`, 넣기로 한 API가 없으면 mock과 `Waiting on BE`,
FE가 정한 갈림길은 `Dev decision` 닫힌 카드, 자료대로면 표의 한 행입니다.

질의는 남의 답이 정말 필요한 항목에만 만듭니다.
후보가 생기면 먼저 아래 흐름도와 표로 거릅니다.

```mermaid
flowchart LR
	q1{"FE 코드가<br>한 줄이라도 있는가?"} -- 아니요 --> q2{"FE에<br>영향이 있는가?"} -- 예 --> r1("Follow-up 표")
	q2 -- 아니요 --> r2("묻지 않음")
	q1 -- 예 --> q3{"FE만으로<br>정할 수 있는가?"} -- 예 --> q4{"서버 값의<br>뜻이나 집계인가?"} -- 예 --> r3("그대로 그려<br>캡처로 대조")
	q4 -- 아니요 --> r4("Dev decision<br>닫힌 카드")
	q3 -- 아니요 --> q5{"넣기로 정한 기능의<br>API가 spec에 없는가?"} -- 예 --> r5("mock으로 구현,<br>Expected from BE")
	q5 -- 아니요 --> r6("질의")
```

| 후보 | 처리 |
| --- | --- |
| FE 코드가 0줄인 항목. 서버 정렬 기본값, 서버가 거르는 규칙 | 질의 없음. `Follow-up`의 `구현 후 확인 사항` 표 |
| BE가 아직 안 준 endpoint나 필드 | 지금 spec 위 mock으로 먼저 구현. `구현 단계`의 연동 단계는 `Waiting on BE`. 형식은 `Expected from BE`에 제안 |
| 넣을지 정해지지 않은 기능. 새 endpoint가 필요한 기능도 같음 | 기획에 묻는 질의. 넣기로 정해진 뒤 endpoint가 없으면 위 행대로 mock |
| FE만으로 정할 수 있고 근거 자료가 정하지 않았고 다른 선택지가 실제로 있던 갈림길 | 상태가 `Dev decision`인 닫힌 카드 |
| 근거 자료대로 따른 항목 | 질의가 아니라 구성 요소 표나 규칙 표의 한 행 |
| FE에 영향이 없는 BE 사항 | 묻지 않음 |
| 서버 문자열과 수치의 뜻 | 그대로 그리고 캡처로 대조. 질의 없음 |
| 서버가 안 주는 집계 | FE가 계산. 질의 없음 |
| 기능, 문구, 데이터 기준처럼 기획이나 BE만 아는 항목 | 질의 |
| 입력 규칙이 자료마다 다름 | spec 값을 Fallback으로 적용한 질의. 1.1 |
| 사용자가 답한 내용, 그 밖에 기준 자료표로 정해지는 내용 | 처음부터 닫힌 카드로 씀 |

`Blocked`는 선행 단계가 끝나지 않았거나 Fallback 없는 카드의 차단 단계일 때만 씁니다.
BE 대기는 `Blocked`가 아니라 `Waiting on BE`입니다.

## 관련 규칙

- 5.1: 단계 상태와 BE 대기를 둘 단계
- 2.2: Fallback과 차단 단계
- 2.5: 닫힌 카드의 꼴

**Incorrect 1 (BE 대기와 FE 코드 없는 항목까지 질의로 세어 모든 단계를 막으면 구현을 시작할 수 없는 설계서로 보입니다):**

`coupon-list.md`

```markdown
질의 [default-sort](#default-sort), [status-values](#status-values), [status-endpoint](#status-endpoint)의 답변 전까지 모든 단계가 차단됩니다.

**구현 단계**

| 단계 | 작업 | 선행 단계 | 상태 |
| --- | --- | --- | --- |
| 1 | 조건 줄 | - | Blocked |
| 2 | 쿠폰 표와 권한 | - | Blocked |
| 3 | 연동 | - | Blocked |
| 4 | 검증. e2e | 2, 3 | Blocked |
```

**Correct 1 (BE 대기는 연동 단계와 FE 제안으로, FE 코드 없는 항목은 구현 후 확인 사항으로 뺍니다):**

`coupon-list.md`

```markdown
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
```
