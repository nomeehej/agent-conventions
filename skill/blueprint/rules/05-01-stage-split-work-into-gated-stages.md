---
title: Split Work into Gated Stages
titleKo: 구현 단계 분할과 차단 표시
impact: HIGH
impactDescription: 어느 단계를 지금 시작할 수 있고 무엇이 막는지 한 표로 보이게 합니다
appliesWhen:
  - 화면 설계서의 `Plan`을 쓸 때
  - 구현 순서를 정하거나 바꿀 때
  - 제외: 설계서의 단계 표가 없는 작업 계획인 경우
tags: stage, gate, plan
---

## Split Work into Gated Stages

**Impact: HIGH (어느 단계를 지금 시작할 수 있고 무엇이 막는지 한 표로 보이게 합니다)**

구현은 화면 설계서 `Plan`의 `구현 단계` 표로 나눕니다.
단계마다 끝났음을 보이는 검사 명령 하나를 `단계별 검사 명령` 표에 둡니다.
표는 구현 전에는 계획이고 구현 중에는 진행표입니다.

### 구성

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

### 판단 기준

위에서부터 처음 맞는 행으로 상태를 정합니다.

| 순서 | 조건 | 상태 |
| --- | --- | --- |
| 1 | 코드가 답에 따라 달라지고 Fallback이 없는 미결 질의가 있음 | `Blocked`. 질의 카드의 `차단 단계`에 이 단계 번호 |
| 2 | `선행 단계` 가운데 `Done`이 아닌 단계가 있음 | `Blocked` |
| 3 | BE가 줄 endpoint나 필드가 있어야 시작함 | `Waiting on BE` |
| 4 | 그 밖의 경우 | `Ready`. 검사 명령이 통과하면 `Done` |

### 유의 사항

- Fallback이 있는 질의는 단계를 막지 않습니다. Fallback으로 구현하고 답이 오면 고칩니다.
- Fallback을 두지 않고 단계를 막아도 되는 경우는 `question-write-cards-with-options-and-one-pick`이 정합니다.
- 여러 단계를 막는 질의는 가장 이른 단계를 카드의 `차단 단계`에 적습니다.
- `선행 단계` 칸에는 단계 번호만 적습니다. 값이 없으면 `-`입니다.
- 준비 단계에는 시나리오가 없으므로 시나리오 ID 범위도 없습니다. 시나리오가 있는 첫 단계인 1단계가 `00x`를 씁니다.
- BE 대기는 막힘으로 세지 않고 연동 단계의 `Waiting on BE`로 둡니다.
- 막는 질의나 기다리는 endpoint처럼 표만으로 보이지 않는 결론은 표 앞의 설명 문단에 적습니다.
- 설명 문단에서 질의는 `[usage-no-limit](#usage-no-limit)`처럼 카드의 링크로 가리킵니다.
- FE 코드가 없는 확인 사항은 `Follow-up`의 `구현 후 확인 사항` 표에 둡니다. 필요할 때만 둡니다.
- spec에 없어 FE가 제안한 endpoint와 필드는 `Expected from BE`에 둡니다. 필요할 때만 둡니다.

### 관련 규칙

- `stage-derive-checks-from-state-tables`: 검사 명령이 선택하는 시나리오 ID
- `question-write-cards-with-options-and-one-pick`: 질의 카드의 `차단 단계`와 Fallback

참고: [Scrum Guide: 완료의 정의](https://scrumguides.org/scrum-guide.html#commitment-definition-of-done).

**Incorrect 1 (차단 표시가 없는 할 일 목록이라 무엇부터 시작할 수 있는지 알 수 없습니다):**

<<< ../examples/stage-split-work-into-gated-stages/01-incorrect.markdown

**Correct 1 (단계마다 선행 단계와 상태, 검사 명령을 두고 막힘이 없는 까닭만 설명에 적습니다):**

<<< ../examples/stage-split-work-into-gated-stages/02-correct.markdown

**Incorrect 2 (Fallback이 없는 질의가 2단계를 막는데 `Ready`로 두고 선행 단계가 끝나지 않은 4단계도 `Ready`로 둡니다):**

<<< ../examples/stage-split-work-into-gated-stages/03-incorrect.markdown

**Correct 2 (막힌 단계를 `Blocked`로 두고 카드의 `차단 단계`와 설명에 막는 질의를 적습니다):**

<<< ../examples/stage-split-work-into-gated-stages/04-correct.markdown
