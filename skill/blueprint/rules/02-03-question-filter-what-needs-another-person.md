---
title: Filter What Needs Another Person
titleKo: 외부 답변이 필요한 질의 선별
impact: CRITICAL
impactDescription: 혼자 정할 수 있는 것까지 질의로 쌓여 문서가 시작할 수 없는 것처럼 보이는 일을 막습니다
appliesWhen:
  - 화면 설계서나 `questions.md`에 Q, B 질의나 D 결정을 새로 더할 때
  - Plan 표의 `Depends on` 칸을 채우거나 고칠 때
tags: question, filter, blocking, mock
---

## Filter What Needs Another Person

**Impact: CRITICAL (혼자 정할 수 있는 것까지 질의로 쌓여 문서가 시작할 수 없는 것처럼 보이는 일을 막습니다)**

질의는 남의 답이 정말 필요한 항목에만 만듭니다.
후보가 생기면 먼저 아래 흐름도와 표로 거릅니다.

```mermaid
flowchart LR
	q1{"FE 코드가<br>한 줄이라도 있는가?"} -- 아니요 --> q2{"FE에<br>영향이 있는가?"} -- 예 --> r1("Follow-up 목록")
	q2 -- 아니요 --> r2("묻지 않음")
	q1 -- 예 --> q3{"FE만으로<br>정할 수 있는가?"} -- 예 --> q4{"서버 값의<br>뜻이나 집계인가?"} -- 예 --> r3("그대로 그려<br>캡처 대조, Kept")
	q4 -- 아니요 --> r4("D로 적고<br>Dev decision")
	q3 -- 아니요 --> q5{"BE가 아직 안 준<br>API인가?"} -- 예 --> r5("mock으로 구현,<br>Expected from BE 표")
	q5 -- 아니요 --> r6("질의")
```

| 후보 | 처리 |
| --- | --- |
| FE 코드가 0줄인 항목. 서버 정렬 기본값, 서버가 거르는 규칙 | 질의 없음. 구현 뒤 대조하는 Follow-up 목록 |
| BE가 아직 안 준 endpoint나 필드 | 지금 spec 위 mock으로 먼저 구현. Plan의 연동 단계와 Expected from BE 표로 |
| FE만으로 정할 수 있고 근거 자료가 정하지 않았고 다른 선택지가 실제로 있던 갈림길 | 종결한 D 결정. Dev decision |
| 근거 자료대로 따른 항목 | 질의가 아니라 부분 표나 규칙 표의 한 줄 |
| FE에 영향이 없는 BE 사항 | 묻지 않음 |
| 서버 문자열과 수치의 뜻 | 그대로 그리고 캡처로 대조. Kept |
| 서버가 안 주는 집계 | FE가 계산. Kept |
| 기능, 문구, 데이터 기준처럼 기획이나 BE만 아는 항목 | 질의 |
| 사용자가 답한 내용, 기준 자료표로 정해지는 내용 | 처음부터 종결 질의로 씀 |

관련 규칙:

- `stage-split-work-into-gated-stages`: 단계를 막는지, BE 대기를 둘 단계
- `question-close-cards-in-place-with-the-result`: 종결 질의의 꼴

**Incorrect 1 (BE 대기를 화면 단계를 막는 질의로 세면 구현을 시작할 수 없는 문서로 보입니다):**

<<< ../examples/question-filter-what-needs-another-person/01-incorrect.markdown

**Correct 1 (막는 질의만 남기고 BE 대기는 연동 단계로, FE 0줄은 Follow-up으로 뺍니다):**

<<< ../examples/question-filter-what-needs-another-person/02-correct.markdown
