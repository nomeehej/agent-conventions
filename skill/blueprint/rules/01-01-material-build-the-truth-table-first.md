---
title: Build the Truth Table First
titleKo: 기준 자료표 우선 작성
impact: CRITICAL
impactDescription: 근거 자료가 어긋날 때마다 무엇을 따를지 다시 묻지 않고 한 표로 판정합니다
appliesWhen:
  - 새 프로젝트의 개요 문서를 쓸 때
  - Figma, 기획 데모, API spec이 새 판으로 왔을 때
tags: material, truth, overview
---

## Build the Truth Table First

**Impact: CRITICAL (근거 자료가 어긋날 때마다 무엇을 따를지 다시 묻지 않고 한 표로 판정합니다)**

설계 문서를 쓰기 전에 근거 자료마다 무엇의 기준인지 `overview.md`에 기준 자료표로 정합니다.

### 구성

근거 자료는 보통 다섯입니다. 프로젝트에 있는 근거 자료만 적습니다.

| 근거 자료 | 기준 항목 | 문서에서 쓰는 위치 |
| --- | --- | --- |
| Figma | 모양, 배치, 문구, 색, 표기 | 구역 절, 그림 |
| 기획 데모 | 기능, 데이터, 계산, 선택 공유 | 구역 절의 흐름, Loading, empty and errors |
| API spec | endpoint, 필드 이름과 타입 | Data and API 절 |
| 지금 코드와 옛 저장소 | 가져다 쓸 것, 되살릴 것 | Reuse 절 |
| 운영 캡처 | 실제 값, 응답 모양 | 그 값을 쓰는 절, Mock의 `Response` 칸 |

### 판단 기준

```mermaid
flowchart LR
	q1{"사용자가 앞서<br>직접 정한 것인가?"} -- 예 --> r1("표로 뒤집지 않음,<br>어긋나면 R로 올림")
	q1 -- 아니요 --> q2{"전달문뿐인가?"} -- 예 --> r2("전달문이 가리키는<br>근거 자료를 찾아 확정")
	q2 -- 아니요 --> q3{"근거 자료끼리<br>다른가?"} -- 예 --> r3("표의 종류로 정함,<br>어려우면 질의")
	q3 -- 아니요 --> r4("그 근거 자료로 확정")
```

### 용어

- 전달문은 기획이 변경과 새 판을 넘길 때 보내는 설명 글입니다.
- `R`은 앞선 답과 새 근거 자료가 어긋날 때 다시 묻는 재질의입니다.

### 유의 사항

- 판이 바뀌면 표의 판 번호와 날짜를 고칩니다.
- 결과가 `Per Figma`, `Per demo`, `Per spec`, `Per capture`인 질의는 새 판이 오면 대조표에서 다시 맞춰 봅니다.

### 관련 규칙

- `question-keep-cards-in-the-screen-doc`: `R`의 꼴
- `question-close-cards-in-place-with-the-result`: `R`을 올리는 법
- `material-compare-sources-item-by-item`: 대조표

**Incorrect 1 (기준 자료표 없이 Figma 샘플로 기능과 데이터까지 확정합니다):**

<<< ../examples/material-build-the-truth-table-first/01-incorrect.markdown

**Correct 1 (개요 문서의 기준 자료표로 근거 자료마다 기준 항목과 문서에서 쓰는 위치를 정합니다):**

<<< ../examples/material-build-the-truth-table-first/02-correct.markdown
