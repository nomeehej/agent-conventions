---
title: Name Sections in English and Labels in Formal Korean
titleKo: 영어 절 이름과 보고서 문체의 한국어 이름
impact: HIGH
impactDescription: 가리킬 때 쓰는 절 이름과 상태 낱말은 고정하고 이름 줄과 표 머리는 보고서 문체로 맞춰 문서마다 이름이 갈리지 않게 합니다
appliesWhen:
  - 설계서의 대분류, 중분류, 이름 줄, 표 머리, 항목 이름을 정할 때
  - 설계서에 단계, 질의, 문서의 상태 낱말을 쓸 때
tags: writing, labels, vocabulary, status
---

## Name Sections in English and Labels in Formal Korean

**Impact: HIGH (가리킬 때 쓰는 절 이름과 상태 낱말은 고정하고 이름 줄과 표 머리는 보고서 문체로 맞춰 문서마다 이름이 갈리지 않게 합니다)**

대분류와 중분류의 이름, 상태 낱말은 영어로 씁니다.
다른 절과 다른 파일에서 `[Filter bar]`처럼 그 이름으로 가리키기 때문입니다.
이름 줄, 표 머리, 항목 이름은 보고서에 쓰는 행정 문체의 한국어 명사구로 씁니다.

### 영어와 한국어

| 대상 | 언어 | 예 |
| --- | --- | --- |
| 대분류 | 대문자 영어 | `V. SCREEN`, `VIII. REFERENCE` |
| 중분류 | 영어 | `V.1 Filter bar`, `III.1 Follow-up`, `V.3 Loading, empty and errors` |
| 질의 카드의 중분류 | kebab-case 영어 id | `IV.1 usage-no-limit` |
| 상태 낱말 | 영어. 아래 고정 목록 | `Waiting on BE` |
| 이름 줄 | 한국어 명사구 | `[ 구현 후 확인 사항 ]`, `[ 권한 미보유 시 화면 ]` |
| 표 머리, 항목 이름 | 한국어 명사구 | `선행 단계`, `차단 단계`, `영향 범위` |
| 문단, 표 칸 | 한국어 | `기본값 = 전체` |
| 코드 이름, 역할 값, 고유 이름 | 원래 글자 그대로 | `useGetCoupons`, `admin`, `Figma`, `API`, `ID`, `Fallback` |

### 행정 문체 이름

이름은 기재, 표시, 변경, 답변, 미결, 완료처럼 보고서에 쓰는 한자어로 짓습니다.
풀어 쓴 말로 이름을 지으면 문서마다 다른 이름이 생기기 때문입니다.

| 쓰지 않는 이름 | 대신 |
| --- | --- |
| `구현 뒤에 확인할 것` | `구현 후 확인 사항` |
| `화면이 하는 일` | `주요 기능` |
| `범위와 끝났다고 보는 기준` | `범위 및 완료 기준` |
| `단계마다 돌릴 명령` | `단계별 검사 명령` |
| `권한이 없을 때 보이는 화면` | `권한 미보유 시 화면` |
| `지금 어떤지`, `언제 볼지` | `현재 상태`, `확인 시점` |

### 상태 낱말

상태 낱말은 아래 목록에서만 선택하고 풀이하지 않습니다.

| 대상 | 낱말 |
| --- | --- |
| 구현 단계 | `Ready`, `Waiting on BE`, `Blocked`, `Done` |
| 미결 질의 | `Needs answer`, `Waiting on BE`, `Waiting on plan`, `User decides` |
| 닫힌 질의 | `As recommended`, `Per Figma`, `Per demo`, `Per spec`, `Per capture`, `Dev decision`, `User` 가운데 하나와 일자. 예: `As recommended 2026-12-04` |
| 문서 | `Design`, `In progress`, `Done` |

### 유의 사항

- 표 머리와 이름 줄에는 상태 낱말을 쓰지 않습니다. 상태 칸과 헷갈리기 때문입니다.
- 단계를 막는 앞 단계의 칸 이름은 `선행 단계`입니다.
- 날짜는 `2026-12-04` 꼴입니다. `12/4`처럼 줄여 쓰지 않습니다.

### 관련 규칙

- `writing-write-only-what-tables-cannot-show`: 표 칸과 문단의 문장
- `question-write-cards-with-options-and-one-pick`: 질의 카드의 항목 이름

참고: [Microsoft Writing Style Guide: 표](https://learn.microsoft.com/en-us/style-guide/scannable-content/tables).

**Incorrect 1 (중분류를 한국어로 짓고 이름 줄과 표 머리를 풀어 쓴 말로 씁니다):**

<<< ../examples/writing-name-sections-in-english-and-labels-in-formal-korean/01-incorrect.txt

**Correct 1 (중분류는 영어, 이름 줄과 표 머리는 행정 문체의 명사구로 씁니다):**

<<< ../examples/writing-name-sections-in-english-and-labels-in-formal-korean/02-correct.txt

**Incorrect 2 (표 머리를 영어로 써서 한국어 칸과 섞입니다):**

<<< ../examples/writing-name-sections-in-english-and-labels-in-formal-korean/03-incorrect.txt

**Correct 2 (표 머리는 한국어, 상태 칸의 값만 영어 상태 낱말로 씁니다):**

<<< ../examples/writing-name-sections-in-english-and-labels-in-formal-korean/04-correct.txt

**Incorrect 3 (목록에 없는 상태 낱말과 줄인 날짜를 씁니다):**

<<< ../examples/writing-name-sections-in-english-and-labels-in-formal-korean/05-incorrect.txt

**Correct 3 (닫힌 질의의 상태 낱말과 일자를 씁니다):**

<<< ../examples/writing-name-sections-in-english-and-labels-in-formal-korean/06-correct.txt
