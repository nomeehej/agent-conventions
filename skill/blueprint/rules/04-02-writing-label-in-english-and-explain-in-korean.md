---
title: Label in English and Explain in Korean
titleKo: 영어 라벨과 한국어 설명
impact: HIGH
impactDescription: 어색한 한국어 라벨과 지어낸 상태 말을 없애 표와 질의를 한눈에 읽게 합니다
appliesWhen:
  - 설계 문서의 표 머리, 상태, 질의 항목 이름을 정할 때
  - 새 상태 말이나 질의 항목 이름을 만들려 할 때
tags: writing, labels, vocabulary
---

## Label in English and Explain in Korean

**Impact: HIGH (어색한 한국어 라벨과 지어낸 상태 말을 없애 표와 질의를 한눈에 읽게 합니다)**

라벨은 영어, 내용은 한국어입니다.
한국어로 옮기면 어색한 낱말을 억지로 옮기지 않습니다.

### 영어와 한국어

| 대상 | 언어 |
| --- | --- |
| 절 제목, 표 머리 | 영어 |
| 상태 낱말 칸 머리 `대기`, `빈 값`, `실패` | 한국어. 테스트 제목과 같은 낱말 |
| 질의의 대상 표 머리 `To`, `Blocks`, `Where`와 항목 이름(`question-write-cards-with-options-and-one-pick`의 표) | 영어 |
| 상태 | 영어 |
| frontmatter `name` | 영어 |
| 본문, 캡션 | 한국어 |
| frontmatter `label`, 질의 제목 줄 | 한국어 |

### 상태 어휘

상태 말은 고정 목록에서 선택합니다. 새 말을 만들기 전에 아래 표부터 봅니다.

| 쓰임 | 어휘 |
| --- | --- |
| 열린 질의 | `Needs answer`, `Waiting on BE`, `Waiting on plan`, `User decides` |
| 결과 | `As recommended`, `Per Figma`, `Per demo`, `Per spec`, `Per capture`, `Dev decision`, `User`, `Done`, `Kept`, `Rejected`, `N/A`, `Moved`. 모두 뒤에 날짜 |
| 단계 | `Ready`, `Waiting on BE`, `Blocked`, `Done`. `Done`만 뒤에 날짜 |
| 문서 | `Design`, `Implemented`, `Paused` |

### 유의 사항

- 날짜는 `YYYY-MM-DD`로 상태와 같은 `<code>` 안에 씁니다.
- 질의 상태는 `<summary>` 끝 `<code>`입니다.
- `check-docs.mjs`가 질의 상태가 열린 질의나 종결 질의의 제목 줄 안인지, 날짜가 맞게 붙었는지 검사합니다.
- 표 머리와 절 제목에는 상태 어휘를 쓰지 않습니다.
- 표 머리에는 `Blocked by`처럼 상태 어휘가 든 말을 쓰지 않고 `Depends on`을 씁니다. 상태 칸과 헷갈리기 때문입니다.

**Incorrect 1 (질의 항목 이름과 상태를 한국어와 지어낸 말로 쓰면 질의마다 다르게 읽힙니다):**

<<< ../examples/writing-label-in-english-and-explain-in-korean/01-incorrect.markdown

**Correct 1 (영어 항목 이름과 고정 상태 어휘, 한국어 내용으로 씁니다):**

<<< ../examples/writing-label-in-english-and-explain-in-korean/02-correct.markdown
