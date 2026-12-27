---
title: Write Cards with Options and One Pick
titleKo: 질의 카드의 선택지와 추천안 작성
impact: CRITICAL
impactDescription: 답하는 사람이 카드만 읽고 선택할 수 있게 하고 카드가 설명문이 되지 않게 합니다
appliesWhen:
  - 설계서에 질의 카드를 추가하거나 고칠 때
  - 사용자가 질의를 읽고 답을 정하지 못하겠다고 할 때
tags: question, card, options, fallback
---

## Write Cards with Options and One Pick

**Impact: CRITICAL (답하는 사람이 카드만 읽고 선택할 수 있게 하고 카드가 설명문이 되지 않게 합니다)**

미결 카드는 `[ 질의 내용 ]`, `[ 질의 정보 ]`, `[ 선택지 ]` 순서로 쓰고 추천 하나를 Fallback으로 먼저 적용합니다.
경위와 작업 이야기는 적지 않습니다. 답하는 사람은 선택지 표만 읽고 답하기 때문입니다.

### 구성

| 이름 줄 | 내용 |
| --- | --- |
| `[ 질의 내용 ]` | `> 질문 문장` 한 줄. 합니까체. 화면에서 보이는 이름으로 묻는 문장 |
| `[ 질의 정보 ]` | 항목, 내용 두 칸의 표. 항목은 아래 표의 순서 |
| `[ 선택지 ]` | 선택지, 답변, FE 변경 사항 세 칸의 표. `A`, `B`, `C` 한 행씩. 추천 하나에만 `(추천)` |

| 항목 | 내용 | 둘 때 |
| --- | --- | --- |
| 답변자 | 기획, BE, 사용자 | 늘 |
| 상태 | 아래 상태 표의 낱말 | 늘 |
| 답변 | 정한 값 | 닫힌 카드 |
| 결정 사유 | 정한 이유와 버린 대안. 한 줄 | 상태가 `Dev decision`인 카드 |
| Fallback | 답이 오기 전까지 적용하는 선택지. 예: `A` | 미결 카드에서 아래 Fallback 표가 Fallback을 두라고 정할 때 |
| 차단 단계 | 답을 기다리는 `[ 구현 단계 ]`의 단계나 `없음` | 미결 카드 |
| 영향 범위 | 답에 따라 바뀌는 절과 구성 요소. 한 줄에 하나 | 늘 |
| 현재 값 | 지금 본문의 값이나 응답의 값 | 있을 때 |
| 추천 사유 | 추천한 이유 한 줄 | 선택지가 있을 때 |
| 근거 | 근거 자료의 파일, 판, 노드 id, 그림. 한 줄에 하나 | 있을 때 |

### 상태

미결 카드의 상태는 답변자로 정합니다.

| 상태 | 답변자 |
| --- | --- |
| `Waiting on plan` | 기획 |
| `Waiting on BE` | BE |
| `User decides` | 사용자. 앞선 답변과 새 근거 자료가 어긋날 때의 재질의 |
| `Needs answer` | 아직 정하지 못한 답변자 |

### Fallback

- Fallback이 있는 카드는 단계를 막지 않습니다. 차단 단계는 `없음`입니다.
- 본문에서 Fallback을 적용한 값마다 값 뒤에 `Fallback [id]`를 붙입니다.
- Fallback이 없는 카드의 값은 본문에 지어내지 않고 `미정 [id]`로 적습니다.

Fallback을 둘지는 답이 추천과 다를 때 버리는 코드의 크기로 정합니다.

| 상황 | 처리 |
| --- | --- |
| 답이 달라도 먼저 만든 코드를 대부분 그대로 씀. 예: 값, 문구, 표시 형식, 버튼 하나의 변경 | Fallback을 둠 |
| 답에 따라 부품이나 조회 방식이 달라져 먼저 만든 코드를 대부분 버림 | Fallback 행을 두지 않고 차단 단계에 그 단계를 적음 |
| 받을 값이 있어야 화면을 만들 수 있고 대신 쓸 값이 없음 | Fallback 행을 두지 않고 차단 단계에 그 단계를 적음 |

### 유의 사항

- 답변자 `사용자`는 에이전트에게 설계를 맡긴 사람입니다. 화면을 쓰는 사람과 다릅니다.
- 답변자, 상태, Fallback을 문장으로 되풀이하지 않습니다. `[ 질의 정보 ]` 표에 이미 있기 때문입니다.
- 선택지가 있는 카드의 추천은 정확히 하나입니다.
- 받을 값을 묻는 질의처럼 선택지가 없으면 `[ 선택지 ]` 표를 두지 않습니다.
- 항목 이름은 위 표에서만 정합니다. 새 항목 이름을 만들지 않습니다.
- 닫힌 카드의 항목은 답변자, 상태, 답변, 결정 사유, 영향 범위입니다. 결정 사유는 `Dev decision` 카드에만 둡니다.
- 근거가 길면 먼저 줄입니다. 남는 근거는 [Sources]에 두고 근거 행에는 그 절의 이름만 둡니다.

참고: [MADR: 결정 기록 템플릿](https://adr.github.io/madr/),
[Design Docs at Google: 대안](https://www.industrialempathy.com/posts/design-docs-at-google/#alternatives-considered).

**Incorrect 1 (경위를 문단으로 풀어 답하는 사람이 무엇을 선택해야 하는지 알 수 없고 Fallback도 없습니다):**

<<< ../examples/question-write-cards-with-options-and-one-pick/01-incorrect.txt [coupon-list.txt]

**Correct 1 (질의 정보 표, 추천 하나가 있는 선택지, Fallback으로 짧게 끝냅니다):**

<<< ../examples/question-write-cards-with-options-and-one-pick/02-correct.txt [coupon-list.txt]
