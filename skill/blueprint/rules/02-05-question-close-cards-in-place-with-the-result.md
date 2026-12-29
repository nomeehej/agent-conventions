---
title: Close Cards in Place with the Result
titleKo: 질의 카드의 제자리 종결과 결과 기록
impact: CRITICAL
impactDescription: 답이 온 질의의 참조가 끊기지 않고 결정과 질의가 두 곳에 겹쳐 적히지 않게 합니다
appliesWhen:
  - 답이 와서 질의 카드를 닫을 때
  - 질문 없이 정한 갈림길을 설계서에 남길 때
  - 새 근거 자료가 사용자가 앞서 답한 것과 어긋날 때
tags: question, resolve, result, decision, revisions
---

## Close Cards in Place with the Result

**Impact: CRITICAL (답이 온 질의의 참조가 끊기지 않고 결정과 질의가 두 곳에 겹쳐 적히지 않게 합니다)**

답이 오면 카드를 지우지 않고 제자리에서 닫습니다.
id가 남으므로 본문의 `[id](#id)` 링크가 그대로 이어집니다.

### 닫는 법

| 순서 | 고칠 곳 | 내용 |
| --- | --- | --- |
| 1 | `질의 정보` | 상태에 결과와 일자. 예: `As recommended 2026-12-04`. 답변 행을 더함 |
| 2 | `질의 정보` | Fallback, 차단 단계, 현재 값, 추천 사유, 근거 행을 지움. 답변자, 상태, 답변, 영향 범위만 남김 |
| 3 | `선택지`, 질의 그림 | 이름 줄과 표, 그림을 지움 |
| 4 | 본문 | 영향 범위의 값마다 `Fallback [id](#id)`를 떼고 값을 답대로 고침. 출처가 필요하면 `[id](#id)`만 남김 |
| 5 | `Revisions` | `개정 이력` 표 맨 위에 한 행. 근거 = 답변자의 답변, 처리 = 반영한 절 |
| 6 | 카드 순서 | 미결 카드 뒤로 옮기고 `목차`의 줄도 옮겨 `답변 완료 질의.`로 고침 |
| 7 | `구현 단계` | 이 카드가 막던 단계의 상태를 고침 |

### 결과

| 결과 | 뜻 |
| --- | --- |
| `As recommended` | 추천대로 |
| `Per Figma`, `Per demo`, `Per spec`, `Per capture` | 그 근거 자료대로 |
| `Dev decision` | 개발이 정함 |
| `User` | 사용자가 추천과 다르게 정함 |

결과 낱말은 이 일곱만 씁니다. 결과 뒤에는 늘 `2026-12-04`처럼 일자를 붙입니다.

### 판단 기준

| 상황 | 처리 |
| --- | --- |
| 근거 자료가 정하지 않았고 다른 선택지가 실제로 있던 갈림길을 질문 없이 정함 | 처음부터 닫힌 카드. 답변자 = 개발, 상태 = `Dev decision` + 일자. 답변 뒤에 결정 사유 행. `목차`의 기재 내용은 `개발 결정.`으로 시작. 이 갈림길만 해당 |
| 근거 자료대로 따름 | 카드가 아니라 구성 요소 표나 규칙 표의 한 행 |
| 같은 결정이 닫힌 카드와 본문 규칙 표에 함께 있음 | 본문은 규칙만, 카드는 갈림길과 답변만 |
| 새 근거 자료가 사용자가 앞서 답한 것과 어긋남 | 그 답을 뒤집지 않고 새 카드. 상태 = `User decides`, Fallback = 앞선 답 유지, 근거 = `기존 답변 [id](#id)` |

### 유의 사항

- 결정만 모으는 절이나 표를 따로 두지 않습니다.
- 다시 묻는 카드는 옛 카드를 고치지 않고 새 id로 만듭니다. 옛 카드의 답은 그 시점의 기록이기 때문입니다.
- 변경 전의 값과 경위는 `Revisions`에만 둡니다. 답변 행에는 정한 값만 적습니다.

참고: [Michael Nygard: 아키텍처 결정 문서화](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions),
[MADR: 결정 기록 템플릿](https://adr.github.io/madr/).

**Incorrect 1 (답이 온 카드를 지우고 결정 표를 따로 두면 본문의 Fallback 링크가 없는 카드를 가리킵니다):**

<<< ../examples/question-close-cards-in-place-with-the-result/01-incorrect-1.markdown [coupon-list.md]

<<< ../examples/question-close-cards-in-place-with-the-result/01-incorrect-2.markdown [coupon-list.md]

**Correct 1 (카드를 제자리에서 닫고 본문의 Fallback 표시를 떼고 개정 이력에 한 행을 더합니다):**

<<< ../examples/question-close-cards-in-place-with-the-result/02-correct-1.markdown [coupon-list.md]

<<< ../examples/question-close-cards-in-place-with-the-result/02-correct-2.markdown [coupon-list.md]

<<< ../examples/question-close-cards-in-place-with-the-result/02-correct-3.markdown [coupon-list.md]

**Incorrect 2 (새 Figma 메모로 사용자가 앞서 답한 기본값을 그대로 바꿉니다):**

<<< ../examples/question-close-cards-in-place-with-the-result/03-incorrect.markdown [coupon-list.md]

**Correct 2 (앞선 답을 유지하는 Fallback으로 새 `User decides` 카드를 만들고 개정 이력에 질의 등록으로 적습니다):**

<<< ../examples/question-close-cards-in-place-with-the-result/04-correct-1.markdown [coupon-list.md]

<<< ../examples/question-close-cards-in-place-with-the-result/04-correct-2.markdown [coupon-list.md]
