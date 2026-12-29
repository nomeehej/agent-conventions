---
title: Compare Sources Item by Item
titleKo: 근거 자료의 항목별 대조
impact: CRITICAL
impactDescription: 한쪽을 통째로 채택하다 다른 쪽에만 있는 변화와 어긋남을 놓치지 않게 합니다
appliesWhen:
  - 전달문, 기획 데모, Figma가 둘 이상 있는 화면 설계서를 쓸 때
  - 새 판의 데모나 Figma를 옛 판과 견줄 때
tags: material, compare, demo, figma, revisions
---

## Compare Sources Item by Item

**Impact: CRITICAL (한쪽을 통째로 채택하다 다른 쪽에만 있는 변화와 어긋남을 놓치지 않게 합니다)**

근거 자료가 둘 이상이면 항목마다 화면 설계서 `Sources`의 `근거 자료 대조` 표로 대조합니다.
"데모 기준으로 전부"처럼 한쪽을 통째로 채택하지 않습니다.

### 구성

| 항목 | 내용 |
| --- | --- |
| 표 머리 | 항목, 자료, 값, 채택 |
| 한 항목의 행 | 자료마다 한 행. 둘째 자료부터 첫 칸을 비움 |
| 채택 칸 | 채택한 자료와 그 종류. 예: `Figma (배치)`, `프로젝트 기본값 (안쪽 치수)`, `질의 = [id](#id)` |
| 새 판에서 바뀐 항목 | `Revisions`의 `개정 이력` 표에 한 행. 본문은 현행 값으로 고침 |

### 판단 기준

```mermaid
flowchart LR
	q1{"근거 자료끼리<br>같은가?"} -- 예 --> r0("확정")
	q1 -- 아니요 --> q2{"한쪽에만 있거나<br>애매한가?"} -- 예 --> q3{"Figma에만 그려진 조작이나<br>전달문에만 있는 항목인가?"} -- 예 --> r1("그 자료를 따름")
	q3 -- 아니요 --> r2("질의로 남김")
	q2 -- 아니요 --> q4{"기능, 데이터,<br>입력 규칙이 다른가?"} -- 예 --> r3("데모, 없으면 전달문<br>입력 규칙은 spec 값을<br>Fallback으로 둔 질의")
	q4 -- 아니요 --> r4("Figma로 확정<br>모양, 배치, 표기, 문구, 색")
```

| 대조 결과 | 채택 |
| --- | --- |
| 둘이 같음 | 확정 |
| 기능, 데이터가 양쪽에 있고 다름 | 데모. 데모가 없으면 전달문 |
| 입력 규칙이 다름 | spec. 값은 Fallback으로 적용하고 질의로 남김 |
| 모양, 배치, 표기, 문구, 색이 다름 | Figma |
| 안쪽 치수, 글꼴 크기, 모서리 반경, 그림자가 다름 | 프로젝트 기본값 |
| 수정 요청 메모에 적은 치수 | 메모의 값 그대로 |
| Figma에만 그려진 조작(정렬, 토글, 펼침처럼 화면 안에서 끝나는 동작) | Figma. 데모는 조작을 지우는 근거가 아님 |
| 전달문에만 있음 | 전달문이 가리키는 자료. 가리키는 자료가 없으면 전달문 |
| 애매하거나 그 밖의 한쪽에만 있음 | 질의 |

### 유의 사항

- 수정 요청 메모는 기획이 Figma에 붙이는 메모입니다. 질의와 다릅니다.
- Figma나 데모에만 있는 기능은 넣을지를 기획에 묻는 질의로 남깁니다.
  새 endpoint, 필드, 요청 값이 필요한 조작도 같습니다.
- 넣기로 정해진 기능의 endpoint가 spec에 없으면 묻지 않고 mock으로 구현합니다.
  처리는 `question-filter-what-needs-another-person`이 정합니다.
- 전달문에 없고 데모에서만 바뀐 항목도 `Revisions`에 한 행으로 적고 근거 칸에 `전달문 외`를 붙입니다.
  그 행은 전부 질의 후보입니다.
- 데모는 브라우저로 열어 목록 화면의 머리, 툴팁, 조건, 행을 직접 잽니다.
- Figma는 구역 프레임 캡처로 봅니다.
- 상태가 `Per Figma`, `Per demo`, `Per spec`, `Per capture`인 닫힌 질의는 새 판이 오면 대조 표에서 다시 맞춰 봅니다.

**Incorrect 1 (전달문을 통째로 채택해 Figma에만 있는 조작과 데모에만 있는 변화를 놓칩니다):**

<<< ../examples/material-compare-sources-item-by-item/01-incorrect.markdown [coupon-list.md]

**Correct 1 (항목마다 자료별 값과 채택을 적고 전달문 밖의 변화는 개정 이력에 질의로 등록합니다):**

<<< ../examples/material-compare-sources-item-by-item/02-correct-1.markdown [coupon-list.md]

<<< ../examples/material-compare-sources-item-by-item/02-correct-2.markdown [coupon-list.md]
