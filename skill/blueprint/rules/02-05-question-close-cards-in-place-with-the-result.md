---
title: Close Cards in Place with the Result
titleKo: 종결 질의의 제자리 결과 기록
impact: CRITICAL
impactDescription: 풀린 질의의 링크가 끊기지 않고 결정과 질의가 두 절에 겹쳐 적히지 않게 합니다
appliesWhen:
  - 답이 와서 질의를 종결할 때
  - 질문 없이 정한 갈림길을 화면 설계서에 남길 때
  - 새 근거 자료가 사용자가 앞서 답한 것과 어긋날 때
tags: question, resolve, result, decision
---

## Close Cards in Place with the Result

**Impact: CRITICAL (풀린 질의의 링크가 끊기지 않고 결정과 질의가 두 절에 겹쳐 적히지 않게 합니다)**

질의가 풀리면 지우지 않고 제자리에서 종결 꼴로 고쳐 씁니다.
앵커가 남기 때문에 본문의 번호 링크가 그대로 통합니다.

### 닫는 법

```mermaid
flowchart LR
	a("제목 = 결정 한 줄<br>+ 결과 + 날짜") --> b("본문 = Asked,<br>Answer 표") --> c("열린 질의 수<br>갱신") --> d("Plan의 Depends on에서<br>번호 지움")
```

| 항목 | 종결 꼴 |
| --- | --- |
| 제목 줄 | 질문 대신 결정 한 줄. `<b>Q1</b> 환불 주문 = 포함 <code>As recommended 2026-10-07</code>` |
| 본문 | `Asked`, `Answer` 표 한 줄. 무엇을 물었고 무엇으로 정했는지 |
| 순서 | 열린 질의 아래 |

### 판단 기준

| 상황 | 처리 |
| --- | --- |
| 근거 자료가 정하지 않았고 다른 선택지가 실제로 있던 갈림길을 질문 없이 정함 | 처음부터 종결한 D 결정으로 씀. 이 갈림길만 해당 |
| 근거 자료대로 따름 | 질의가 아니라 부분 표나 규칙 표의 한 줄 |
| 같은 결정이 종결 질의와 본문 규칙 표에 함께 있음 | 본문은 규칙만, 질의는 갈림길과 출처만 남김 |
| 새 근거 자료가 사용자가 앞서 답한 것과 어긋남 | 그 답을 뒤집지 않고 `R` 재질의로 올림 |

### 결과

| 결과 | 뜻 |
| --- | --- |
| `As recommended` | 추천대로 |
| `Per Figma`, `Per demo`, `Per spec`, `Per capture` | 그 근거 자료대로 |
| `Dev decision` | 개발이 정함 |
| `User` | 사용자가 정함 |
| `Done` | 했음 |
| `Kept` | 지금대로 |
| `Rejected` | 하지 않음 |
| `N/A` | 질문이 성립하지 않음 |
| `Moved` | 다른 화면이나 변경 요청서로 |

### 유의 사항

- 화면 설계서에 결정만 모으는 절을 따로 두지 않습니다.
- 결과 뒤 날짜는 `YYYY-MM-DD`로 같은 `<code>` 안에 씁니다. `check-docs.mjs`가 날짜 없는 결과를 잡습니다.
- 이유와 경위는 `Answer` 칸 한 줄과 변경 요청서, git에 둡니다.

참고: [Michael Nygard: 아키텍처 결정 문서화](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions),
[MADR: 결정 기록 템플릿](https://adr.github.io/madr/).

**Incorrect 1 (풀린 질의를 지우고 결정만 따로 모으면 같은 결정이 두 절에 적히고 번호 링크가 끊깁니다):**

<<< ../examples/question-close-cards-in-place-with-the-result/01-incorrect.markdown

**Correct 1 (풀린 질의는 제자리 종결 질의로, 질문 없이 정한 것은 D 결정으로, 어긋난 옛 답은 R 재질의로 남깁니다):**

<<< ../examples/question-close-cards-in-place-with-the-result/02-correct.markdown
