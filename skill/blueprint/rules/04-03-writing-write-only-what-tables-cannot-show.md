---
title: Write Only What Tables Cannot Show
titleKo: 표에 드러나지 않는 내용만 쓰는 설명
impact: HIGH
impactDescription: 제목과 표를 되풀이하는 문장과 한 줄에 한 문장씩 쌓는 글을 없애 설명에 결론과 까닭만 남게 합니다
appliesWhen:
  - 설계서에 설명 문단이나 목록을 쓸 때
  - 설계서 표의 칸에 글을 쓸 때
  - 설계서의 문장을 고칠 때
tags: writing, paragraph, list, style
---

## Write Only What Tables Cannot Show

**Impact: HIGH (제목과 표를 되풀이하는 문장과 한 줄에 한 문장씩 쌓는 글을 없애 설명에 결론과 까닭만 남게 합니다)**

설명은 절 제목 바로 아래에 이름 줄 없이 두는 문단이나 목록입니다.
설명에는 표에 드러나지 않는 결론, 까닭, 조건, 결정만 적습니다.
독자는 절의 순서와 상태 낱말을 이미 알고 표는 이름 줄과 표 머리만으로 읽을 수 있기 때문입니다.
적을 것이 없으면 설명을 두지 않습니다.

### 판단 기준

| 내용 | 꼴 |
| --- | --- |
| 까닭과 결과, 조건과 결과처럼 이어지는 내용 | 문단 |
| 사실 하나 | 문장이나 표 칸. 항목 하나짜리 목록은 `관련 정의`의 가리키는 줄만 |
| 서로 독립된 짧은 사실 둘에서 일곱 | `-` 목록 |
| 짧은 사실 여덟 이상 | 표로 바꾸거나 목록을 나눔 |
| 항목마다 속성이 셋 이상 | 표 |

| 적지 않는 문장 | 예 |
| --- | --- |
| 제목이나 이름 줄을 되풀이하는 문장 | `조건 줄은 상태와 검색어를 입력하는 구역입니다.` |
| 표를 소개만 하는 문장 | `상태별 화면은 다음과 같습니다.` |
| 표의 행을 문장으로 다시 쓰는 문단 | `조회 중에는 대기 행 8줄을 표시합니다. 쿠폰이 없으면 ...` |
| 형식의 약속이나 상태 낱말을 풀이하는 문장 | `상태 칸의 Ready는 바로 시작할 수 있는 단계입니다.` |
| 절이 담는 내용을 소개하는 문장 | `이 절은 구현 단계를 적습니다.` |

### 쓰는 법

| 대상 | 쓰는 법 |
| --- | --- |
| 문단 | 합니다체. 결론을 첫 문장에 적음. 한 문단에 주제 하나를 네 문장 안에서 다룸 |
| 문단의 줄 | 한 문단을 한 줄로 이어 씀. 문장마다 줄을 바꾸거나 폭에 맞춰 나누지 않음 |
| 문장 | 까닭과 결과, 조건과 결과는 `-므로`, `-어`, `-면`으로 한 문장에 이음. 관계없는 사실은 다른 문장. 한 문장의 절은 둘까지 |
| 목록 항목 | 표 칸처럼 명사구로 끝내고 마침표 없음. 한 항목이 한 줄 |
| 표 칸 | 짧은 명사구. `표시함`, `늦지 않음`처럼 `-함`, `-됨`, `-음`으로 끝나는 절은 쓰지 않음. `없음`, `있음`, `넓음` 같은 값 낱말은 씀. 기재, 표시, 변경, 답변, 미결, 완료처럼 보고서에 쓰는 한자어 |
| 수 | 숫자와 단위. `8줄`, `20건`, `1,000,000원` |
| 서버와 화면의 문자열 | 큰따옴표 안에 원문 그대로. 예: `"총 발급 수량 없음"`. 코드 이름과 값은 백틱 |
| 기호 | 값과 그 뜻 `기본값 = 전체`, 칸 안에서 값이 오는 방향 `←`와 가는 방향 `→` |
| 날짜 | `2026-12-04`. 문장 안에서는 `2026-12-04일` |

### 유의 사항

- `다음과 같습니다`처럼 정보가 없는 말은 쓰지 않습니다.
- 문서, 값, 파일을 사람처럼 행동하는 주어로 쓰지 않습니다. 프로그램은 주어가 될 수 있습니다.
- 가운뎃점과 줄표는 쓰지 않습니다.
- 화면에 나오는 문구와 테스트 제목을 옮긴 칸은 원문 그대로 둡니다.
  `화면 문구` 표, 오류 표의 `화면 문구` 칸, 시나리오 표가 해당합니다.

### 관련 규칙

- `writing-name-sections-in-english-and-labels-in-formal-korean`: 이름 줄과 표 머리의 낱말
- `writing-write-one-fact-per-table-row`: 한 칸에 사실이 여럿일 때의 이어지는 행

표 앞에 소개하는 문장을 두지 않는 것은 우리 선택입니다.
아래 Google과 Microsoft 문서는 표와 목록 앞에 소개하는 문장을 두라고 권합니다.
설계서에서는 표의 이름 줄로 표를 소개합니다.

참고: [Google Technical Writing One: 문단](https://developers.google.com/tech-writing/one/paragraphs),
[Google 개발자 스타일 가이드: 목록과 표](https://developers.google.com/style/tables#list-or-table),
[Microsoft Writing Style Guide: 목록](https://learn.microsoft.com/en-us/style-guide/scannable-content/lists).

**Incorrect 1 (문장마다 줄을 바꿔 계단처럼 쌓고 까닭과 결과를 다른 문장으로 끊습니다):**

<<< ../examples/writing-write-only-what-tables-cannot-show/01-incorrect.markdown

**Correct 1 (까닭과 결과를 한 문장에 잇고 한 문단을 한 줄로 씁니다):**

<<< ../examples/writing-write-only-what-tables-cannot-show/02-correct.markdown

**Incorrect 2 (설명이 절의 내용과 상태 낱말, Fallback의 뜻을 풀이합니다):**

<<< ../examples/writing-write-only-what-tables-cannot-show/03-incorrect.markdown

**Correct 2 (표에서 보이지 않는 결론만 적습니다):**

<<< ../examples/writing-write-only-what-tables-cannot-show/04-correct.markdown

**Incorrect 3 (표를 소개만 하는 문장을 설명으로 둡니다):**

<<< ../examples/writing-write-only-what-tables-cannot-show/05-incorrect.markdown

**Correct 3 (적을 결론이 없으므로 설명 없이 이름 줄과 표만 둡니다):**

<<< ../examples/writing-write-only-what-tables-cannot-show/06-correct.markdown

**Incorrect 4 (설명 문단이 표의 행을 문장으로 다시 씁니다):**

<<< ../examples/writing-write-only-what-tables-cannot-show/07-incorrect.markdown

**Correct 4 (표에 없는 까닭과 결과만 설명에 적습니다):**

<<< ../examples/writing-write-only-what-tables-cannot-show/08-correct.markdown

**Incorrect 5 (목록 항목을 마침표로 끝나는 문장으로 씁니다):**

<<< ../examples/writing-write-only-what-tables-cannot-show/09-incorrect.markdown

**Correct 5 (목록 항목을 표 칸처럼 명사구로 끝내고 마침표를 찍지 않습니다):**

<<< ../examples/writing-write-only-what-tables-cannot-show/10-correct.markdown
