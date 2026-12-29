---
title: Build the Truth Table First
titleKo: 기준 자료표 우선 작성
impact: CRITICAL
impactDescription: 근거 자료가 어긋날 때마다 무엇을 따를지 다시 묻지 않고 한 표로 판정합니다
appliesWhen:
  - 새 프로젝트의 프로젝트 설계서를 쓸 때
  - Figma, 기획 데모, API spec이 새 판으로 왔을 때
tags: material, truth, project-file
---

## Build the Truth Table First

**Impact: CRITICAL (근거 자료가 어긋날 때마다 무엇을 따를지 다시 묻지 않고 한 표로 판정합니다)**

설계서를 쓰기 전에 근거 자료마다 무엇의 기준인지 프로젝트 설계서 `project.md`의 `Materials`에 표로 정합니다.
화면 설계서는 이 표를 `[project.md Materials](project.md#materials)`로 가리키기만 합니다.

### 구성

`Materials`에는 `자료별 기준 범위` 표와 `자료 불일치 시 기준` 표를 둡니다.
프로젝트에 있는 근거 자료만 적습니다.

| 자료 | 기준 항목 | 기재 위치 |
| --- | --- | --- |
| Figma | 모양, 배치, 문구, 색, 표기 | 구역 중분류와 그 그림 |
| 기획 데모 | 기능, 데이터, 계산, 선택 공유 | 구역 흐름, `Loading, empty and errors` |
| API spec | endpoint, 필드 이름과 형식, 입력 규칙 | `Data and API`, `Validation` |
| 지금 코드와 옛 저장소 | 재사용 부품, 복원 대상 | `Reuse` |
| 응답 캡처 | 실제 값, 응답 모양 | 그 값을 쓰는 절, `Data and API`의 응답 필드 |
| 전달문 | 전달문에만 있는 기능 범위, 지원 환경, 데이터 규모. 기획 데모가 없으면 기능과 데이터도 | `Scope`, `Constraints`. 기능과 데이터는 데모의 기재 위치 |

전달문 행은 전달문에만 있는 내용이 있을 때 둡니다.
전달문이 다른 근거 자료를 가리키는 항목은 그 자료를 기준으로 정합니다.

### 판단 기준

```mermaid
flowchart LR
	q1{"사용자가 앞서<br>직접 정한 것인가?"} -- 예 --> r1("표로 뒤집지 않음,<br>새 User decides 질의")
	q1 -- 아니요 --> q2{"전달문뿐인가?"} -- 예 --> r2("전달문이 가리키는<br>근거 자료로 확정,<br>없으면 전달문")
	q2 -- 아니요 --> q3{"근거 자료끼리<br>다른가?"} -- 예 --> r3("표의 종류로 정함,<br>어려우면 질의")
	q3 -- 아니요 --> r4("그 근거 자료로 확정")
```

### 유의 사항

- 전달문은 기획이 변경과 새 판을 넘길 때 보내는 설명 글입니다.
- 입력 규칙의 기준은 spec입니다. 서버가 그 규칙으로 입력을 거절하기 때문입니다.
- 전달문이나 데모의 입력 규칙이 spec과 다르면 spec 값을 Fallback으로 적용하고 질의로 남깁니다.
- spec에 그 규칙이 없으면 기능과 데이터의 기준 자료를 따릅니다.
- 판이 바뀌면 `Materials`와 화면 설계서 `Sources`의 `참조 자료` 표에서 판과 날짜를 고칩니다.
- 상태가 `Per Figma`, `Per demo`, `Per spec`, `Per capture`인 닫힌 질의는 새 판이 오면 대조 표에서 다시 맞춰 봅니다.

### 관련 규칙

- `question-close-cards-in-place-with-the-result`: 사용자 답변과 어긋날 때 다시 묻는 카드
- `material-compare-sources-item-by-item`: 근거 자료 대조 표

**Incorrect 1 (기준 범위 없이 Figma 샘플 하나로 기능과 데이터까지 확정합니다):**

<<< ../examples/material-build-the-truth-table-first/01-incorrect.markdown [project.md]

**Correct 1 (근거 자료마다 기준 항목과 기재 위치를 정하고 자료가 어긋날 때의 기준을 따로 둡니다):**

<<< ../examples/material-build-the-truth-table-first/02-correct.markdown [project.md]
