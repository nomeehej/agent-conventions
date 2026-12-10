---
title: Write Cards with Options and One Pick
titleKo: 질의의 선택지와 추천안 작성
impact: CRITICAL
impactDescription: 답하는 사람이 질의만 읽고 선택할 수 있게 하고 질의가 설명문이 되지 않게 합니다
appliesWhen:
  - 화면 설계서나 `questions.md`에 질의를 추가하거나 고칠 때
  - 사용자가 질의를 읽고 답을 정하지 못하겠다고 할 때
tags: question, card, options
---

## Write Cards with Options and One Pick

**Impact: CRITICAL (답하는 사람이 질의만 읽고 선택할 수 있게 하고 질의가 설명문이 되지 않게 합니다)**

열린 질의는 제목 줄, 대상 표, 선택지 표, 항목 목록 순서로 씁니다.
경위와 작업 이야기는 적지 않습니다.

### 구성

| 항목 | 내용 |
| --- | --- |
| 제목 줄 | `<summary><b>번호</b> 질문 한 줄 <code>Status</code></summary>` |
| 대상 표 | `To`, `Blocks`, `Where` 한 줄. 누구에게, 막는 Plan 단계나 `없음`, 화면의 위치 링크 |
| 그림 | 위치가 글로 안 잡히면 영역 표시 그림 하나. B 질의는 `question-give-be-cards-a-figure` |
| 선택지 표 | `Option`, `Answer`, `FE change`. `A`, `B`, `C` 한 줄씩. 추천 하나에만 금색 별 그림 `img/star.svg` |
| 항목 목록 | `- Now =`, `- Why =`, `- Evidence =`, `- Ask =`, `- Fallback =` 가운데 필요한 항목만 |

### 항목 목록

| 이름 | 내용 |
| --- | --- |
| `Now` | 지금 동작이나 지금 그린 꼴 |
| `Why` | 추천 이유 한 줄 |
| `Evidence` | 근거 자료 링크. Figma 노드, 캡처, spec 커밋 |
| `Ask` | 상대에게 묻는 내용 한 줄. 상대가 읽으므로 완전한 문장 |
| `Fallback` | 답 전에 쓰는 값. 있으면 그 질의는 단계를 막지 않습니다 |

항목 이름은 이 다섯에서만 정합니다. 새 항목 이름을 만들지 않습니다.

### 상태

열린 질의 상태는 답하는 사람으로 정합니다.

| 상태 | 뜻 |
| --- | --- |
| `Waiting on plan` | 기획이 답할 Q 질의 |
| `Waiting on BE` | BE가 답할 B 질의 |
| `User decides` | 사용자가 답할 R 재질의 |
| `Needs answer` | 답할 사람을 아직 못 정한 질의 |

### 유의 사항

- 제목 줄에는 백틱, 링크, `**`가 적용되지 않습니다. 제목 줄이 HTML이기 때문입니다.
- 강조는 `<b>`, 코드 글자는 `<code>`만 씁니다.
- 선택지가 있는 질의의 추천은 정확히 하나입니다.
- 추천이 없으면 선택지 표를 두지 않고 `Ask` 한 줄로 묻습니다.
- 질의 안에는 접기를 넣지 않습니다.
- 근거가 길면 먼저 줄입니다. 남는 근거는 변경 요청서에 두고 `Evidence`에 링크만 둡니다.

참고: [MADR: 결정 기록 템플릿](https://adr.github.io/madr/),
[Design Docs at Google: 대안](https://www.industrialempathy.com/posts/design-docs-at-google/#alternatives-considered).

**Incorrect 1 (경위와 속뜻을 문장으로 풀어 답하는 사람이 무엇을 선택해야 하는지 알 수 없습니다):**

<<< ../examples/question-write-cards-with-options-and-one-pick/01-incorrect.markdown

**Correct 1 (대상 표, 선택지와 추천 하나, 이유 한 줄로 짧게 끝냅니다):**

<<< ../examples/question-write-cards-with-options-and-one-pick/02-correct.markdown
