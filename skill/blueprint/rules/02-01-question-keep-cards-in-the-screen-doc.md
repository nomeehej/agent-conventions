---
title: Keep Cards in the Screen Doc
titleKo: 질의의 화면 설계서 배치와 프로젝트 단일 번호
impact: CRITICAL
impactDescription: 질의 번호를 누를 때마다 다른 문서로 이동하지 않고 그 화면을 읽던 문서 안에서 질의와 답을 보게 합니다
appliesWhen:
  - 설계 중에 결정이나 질의가 생겨 번호를 붙일 때
  - 화면 설계서 본문에서 결정이나 질의를 가리킬 때
  - `questions.md` 목록을 쓰거나 고칠 때
tags: question, numbering, questions-page, card
---

## Keep Cards in the Screen Doc

**Impact: CRITICAL (질의 번호를 누를 때마다 다른 문서로 이동하지 않고 그 화면을 읽던 문서 안에서 질의와 답을 보게 합니다)**

질의는 그 화면 설계서의 `## Questions` 절에 둡니다.
번호는 프로젝트 안에서 하나입니다.

### 번호 체계

번호는 답하는 사람으로 가릅니다.

```mermaid
flowchart LR
	q1{"앞선 사용자 답과<br>새 근거 자료가 어긋나는가?"} -- 예 --> r("R, 사용자가 답함")
	q1 -- 아니요 --> q2{"FE만으로<br>정할 수 있는가?"} -- 예 --> d("D, Dev decision으로 종결")
	q2 -- 아니요 --> q3{"BE가<br>답하는가?"} -- 예 --> b("B, BE가 답함")
	q3 -- 아니요 --> q("Q, 기획이 답함")
```

| 번호 | 뜻 | 답하는 사람 |
| --- | --- | --- |
| D | 개발 결정. 근거 자료가 정하지 않았고 다른 선택지가 실제로 있던 갈림길은 질문 없이 정해도 D | 개발자. Dev decision으로 종결 |
| Q | 기획과 디자인 질의 | 기획 |
| B | BE 질의 | BE |
| R | 앞선 답과 새 근거 자료가 어긋날 때 다시 묻는 재질의 | 사용자 |

- 번호는 지워도 다시 쓰지 않습니다.
- 화면 설계서마다 1부터 번호를 새로 매기지 않습니다.

### 형식과 링크

| 항목 | 쓰는 법 |
| --- | --- |
| 질의 | `<details id="q3">` 접기. 다음 줄 `<summary>`가 제목 줄. 그 뒤 빈 줄이 없으면 질의 안 표가 원문으로 보임 |
| 같은 문서의 링크 | 번호 글자에 `#q3` 주소. 누르면 질의 제목 줄로 이동 |
| 다른 문서의 링크 | 번호 글자에 `screen/orders.md#q3` 주소. 질의가 있는 화면 설계서를 가리킴 |
| 두 화면에 걸친 질의 | 질의는 한 화면에만. 다른 화면의 `Questions` 절은 번호, 상태, 위치 표로 가리킴 |
| 화면에 묶이지 않는 질의 | `questions.md`의 `Project` 절에 질의 |
| `questions.md` 첫머리 | 화면별 목록 표. `Screen`, `Open`, `Resolved`, `Note` 칸. 열린 번호는 링크 |

### 열린 질의 수

| 조건 | `Questions` 절 첫 줄의 시작 |
| --- | --- |
| 열린 질의가 있음 | `열린 것 N개, 풀린 것 M개.` |
| 열린 질의가 없음 | `열린 것 없음, 풀린 것 M개.` |

- `check-docs.mjs`가 이 꼴의 `열린 것` 수를 읽어 그 문서의 열린 질의 수와 대조합니다.
- `questions.md` 목록 표의 열린 번호도 같게 둡니다.

### 관련 규칙

- `question-write-cards-with-options-and-one-pick`: 질의 안의 칸
- `question-close-cards-in-place-with-the-result`: 종결하는 법

참고: [Michael Nygard: 아키텍처 결정 문서화](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions).

**Incorrect 1 (화면 설계서마다 번호를 새로 매겨 같은 Q1이 두 문서에서 다른 질의가 됩니다):**

<<< ../examples/question-keep-cards-in-the-screen-doc/01-incorrect-1.markdown [screen/orders.md]

<<< ../examples/question-keep-cards-in-the-screen-doc/01-incorrect-2.markdown [screen/customer-detail.md]

**Correct 1 (질의는 화면 설계서의 Questions 절에 두고 질의 목록은 목록 표로 가리킵니다):**

<<< ../examples/question-keep-cards-in-the-screen-doc/02-correct-1.markdown [screen/orders.md]

<<< ../examples/question-keep-cards-in-the-screen-doc/02-correct-2.markdown [questions.md]
