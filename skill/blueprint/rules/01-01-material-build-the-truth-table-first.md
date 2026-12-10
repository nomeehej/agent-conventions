---
title: Build the Truth Table First
titleKo: 재료 정답표를 먼저 만듭니다
impact: CRITICAL
impactDescription: 재료가 어긋날 때마다 무엇을 따를지 다시 묻지 않고 한 표로 판정합니다
appliesWhen:
  - 새 프로젝트의 overview 문서를 쓸 때
  - Figma, 기획 데모, API spec이 새 판으로 왔을 때
tags: material, truth, overview
---

## Build the Truth Table First

**Impact: CRITICAL (재료가 어긋날 때마다 무엇을 따를지 다시 묻지 않고 한 표로 판정합니다)**

설계 문서를 쓰기 전에 재료마다 무엇의 정답인지 `overview.md`에 표로 정합니다.
재료는 보통 다섯입니다. 프로젝트에 있는 것만 적습니다.

```mermaid
flowchart LR
	q1{"사용자가 앞서<br>직접 정한 것인가?"} -- 예 --> r1("표로 뒤집지 않음,<br>어긋나면 R로 올림")
	q1 -- 아니요 --> q2{"전달문뿐인가?"} -- 예 --> r2("전달문이 가리키는<br>재료를 찾아 확정")
	q2 -- 아니요 --> q3{"재료끼리<br>다른가?"} -- 예 --> r3("표의 종류로 정함,<br>어려우면 질문")
	q3 -- 아니요 --> r4("그 재료로 확정")
```

| 재료 | 정답인 것 | 문서에서 쓰는 자리 |
| --- | --- | --- |
| Figma | 모양, 배치, 문구, 색, 표기 | 구역 절, 그림 |
| 기획 데모 | 기능, 데이터, 계산, 선택 공유 | 구역 절의 흐름, Loading, empty and errors |
| API spec | endpoint, 필드 이름과 타입 | Data and API 절 |
| 지금 코드와 옛 저장소 | 가져다 쓸 것, 되살릴 것 | Reuse 절 |
| 운영 캡처 | 실제 값, 응답 모양 | 그 값을 쓰는 절, Mock의 `Response` 칸 |

전달문은 기획이 변경과 새 판을 넘길 때 보내는 설명 글입니다.
전달문은 근거일 뿐 혼자서 정답이 되지 않습니다. 전달문이 가리키는 재료를 찾아 그쪽으로 확정합니다.
사용자가 앞서 직접 정한 것은 새 재료와 달라도 표로 뒤집지 않습니다.
R은 앞선 답과 새 재료가 어긋난 것을 다시 묻는 카드입니다.
R의 꼴은 `question-keep-cards-in-the-screen-doc`가 정의합니다.
올리는 법은 `question-close-cards-in-place-with-the-result`가 정합니다.
Figma와 데모에서 같은 항목이 다르면 정답표의 종류로 가릅니다. 가르기 어려우면 질문으로 남깁니다.

판이 바뀌면 표의 판 번호와 날짜를 고칩니다.
결과가 `Per Figma`, `Per demo`, `Per spec`, `Per capture`인 카드는 새 판과 다시 대조합니다.

**Incorrect 1 (정답표 없이 Figma 샘플로 기능과 데이터까지 확정합니다):**

<<< ../examples/material-build-the-truth-table-first/01-incorrect.markdown

**Correct 1 (overview의 정답표로 재료마다 정답인 것과 쓰는 자리를 정합니다):**

<<< ../examples/material-build-the-truth-table-first/02-correct.markdown
