---
layer: full
readWhen: `Plan`을 쓰거나 단계 상태를 정할 때
---

# 구현 단계 분할과 차단 표시

`Plan`의 `구현 단계` 표(단계, 작업, 선행 단계, 상태)로 나누고 단계마다 검사 명령 하나를 둡니다.
`Blocked`는 선행 단계 미완료나 Fallback 없는 질의뿐이고 BE 대기는 `Waiting on BE`입니다.

구현은 화면 설계서 `Plan`의 `구현 단계` 표로 나눕니다.
단계마다 끝났음을 보이는 검사 명령 하나를 `단계별 검사 명령` 표에 둡니다.
표는 구현 전에는 계획이고 구현 중에는 진행표입니다.

## 구성

| 단계 | 작업 |
| --- | --- |
| 준비 | 단계 번호 `0`. 부품 승격, 새 ui 부품, 동작 확인용 임시 코드. 필요할 때만 |
| 구역 | 화면 구역 하나씩. 지금 spec 위 mock으로 |
| 연동 | BE가 주는 대로 spec 재생성, 깨진 곳 수정, BE를 기다리며 숨긴 열 표시 |
| 검증 | e2e, 캡처 대조, 사용자 확인 |

| 표 | 칸 |
| --- | --- |
| `구현 단계` | `단계`, `작업`, `선행 단계`, `상태` |
| `단계별 검사 명령` | `단계`, `검사 명령`. 명령이 없는 단계는 `캡처 대조` |

## 판단 기준

위에서부터 처음 맞는 행으로 상태를 정합니다.

| 순서 | 조건 | 상태 |
| --- | --- | --- |
| 1 | 코드가 답에 따라 달라지고 Fallback이 없는 미결 질의가 있음 | `Blocked`. 질의 카드의 `차단 단계`에 이 단계 번호 |
| 2 | `선행 단계` 가운데 `Done`이 아닌 단계가 있음 | `Blocked` |
| 3 | BE가 줄 endpoint나 필드가 있어야 시작함 | `Waiting on BE` |
| 4 | 그 밖의 경우 | `Ready`. 검사 명령이 통과하면 `Done` |

## 유의 사항

- Fallback이 있는 질의는 단계를 막지 않습니다. Fallback으로 구현하고 답이 오면 고칩니다.
- Fallback을 두지 않고 단계를 막아도 되는 경우는 2.2가 정합니다.
- 여러 단계를 막는 질의는 가장 이른 단계를 카드의 `차단 단계`에 적습니다.
- `선행 단계` 칸에는 단계 번호만 적습니다. 값이 없으면 `-`입니다.
- 준비 단계에는 시나리오가 없으므로 시나리오 ID 범위도 없습니다. 시나리오가 있는 첫 단계인 1단계가 `00x`를 씁니다.
- BE 대기는 막힘으로 세지 않고 연동 단계의 `Waiting on BE`로 둡니다.
- 막는 질의나 기다리는 endpoint처럼 표만으로 보이지 않는 결론은 표 앞의 설명 문단에 적습니다.
- 설명 문단에서 질의는 `[usage-no-limit](#usage-no-limit)`처럼 카드의 링크로 가리킵니다.
- FE 코드가 없는 확인 사항은 `Follow-up`의 `구현 후 확인 사항` 표에 둡니다. 필요할 때만 둡니다.
- spec에 없어 FE가 제안한 endpoint와 필드는 `Expected from BE`에 둡니다. 필요할 때만 둡니다.

## 관련 규칙

- 5.3: 검사 명령이 선택하는 시나리오 ID
- 2.2: 질의 카드의 `차단 단계`와 Fallback

참고: [Scrum Guide: 완료의 정의](https://scrumguides.org/scrum-guide.html#commitment-definition-of-done).

**Incorrect 1 (차단 표시가 없는 할 일 목록이라 무엇부터 시작할 수 있는지 알 수 없습니다):**

```markdown
**구현 단계**

- 조건 줄 만들기
- 쿠폰 표 만들기 (기획 답 기다리는 중)
- 상태 변경 붙이기 (BE)
- 테스트
```

**Correct 1 (단계마다 선행 단계와 상태, 검사 명령을 두고 막힘이 없는 까닭만 설명에 적습니다):**

```markdown
미결 질의는 모두 Fallback이 있어 질의로 차단되는 단계는 없습니다. 3단계는 BE의 상태 변경 endpoint 확정을 기다립니다.

**구현 단계**

| 단계 | 작업 | 선행 단계 | 상태 |
| --- | --- | --- | --- |
| 1 | 조건 줄 | - | Ready |
| 2 | 쿠폰 표와 권한 | - | Ready |
| 3 | 연동. 상태 변경 endpoint를 `npm run kubb:generate`로 생성 | - | Waiting on BE |
| 4 | 검증. e2e | 2, 3 | Blocked |

**단계별 검사 명령**

| 단계 | 검사 명령 |
| --- | --- |
| 1 | `npx playwright test --project=integration --grep 'CPL-00'` |
| 2 | `npx playwright test --project=integration --grep 'CPL-01'` |
| 3 | `npx playwright test --project=integration --grep 'CPL-02'` |
| 4 | `npx playwright test --project=e2e --grep 'CPL-03'` |
```

**Incorrect 2 (Fallback이 없는 질의가 2단계를 막는데 `Ready`로 두고 선행 단계가 끝나지 않은 4단계도 `Ready`로 둡니다):**

```markdown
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
```

**Correct 2 (막힌 단계를 `Blocked`로 두고 카드의 `차단 단계`와 설명에 막는 질의를 적습니다):**

```markdown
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
```
