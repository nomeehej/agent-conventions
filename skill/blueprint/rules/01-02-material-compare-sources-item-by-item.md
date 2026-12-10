---
title: Compare Sources Item by Item
titleKo: 근거 자료의 항목별 대조
impact: CRITICAL
impactDescription: 한쪽을 통째로 채택하다 다른 쪽에만 있는 변화와 어긋남을 놓치지 않게 합니다
appliesWhen:
  - 전달문, 기획 데모, Figma가 둘 이상 있는 화면 설계서나 변경 요청서를 쓸 때
  - 새 판의 데모나 Figma를 옛 판과 견줄 때
tags: material, compare, demo, figma
---

## Compare Sources Item by Item

**Impact: CRITICAL (한쪽을 통째로 채택하다 다른 쪽에만 있는 변화와 어긋남을 놓치지 않게 합니다)**

근거 자료가 둘 이상이면 항목마다 한 줄씩 표로 대조합니다. "데모 기준으로 전부"처럼 한쪽을 통째로 채택하지 않습니다.
표 칸은 항목, 데모, Figma, 지금 코드, 처리입니다. 처리는 기준 자료표의 종류로 정합니다.
대조표는 변경 요청서면 `Items` 절 아래, 새 화면 설계서면 `Reference` 장의 `Sources` 절에 펼쳐 둡니다.

```mermaid
flowchart LR
	q1{"근거 자료끼리<br>같은가?"} -- 예 --> r0("확정")
	q1 -- 아니요 --> q2{"한쪽에만 있거나<br>애매한가?"} -- 예 --> q3{"Figma에만 그려진<br>조작인가?"} -- 예 --> r1("Figma를 따름")
	q3 -- 아니요 --> r2("질의로 남김")
	q2 -- 아니요 --> q4{"기능이나 데이터가<br>다른가?"} -- 예 --> r3("데모로 확정")
	q4 -- 아니요 --> r4("Figma로 확정<br>모양, 배치, 표기, 문구, 색")
```

| 대조 결과 | 처리 |
| --- | --- |
| 둘이 같음 | 확정 |
| 기능, 데이터가 양쪽에 있고 다름 | 데모로 확정 |
| 모양, 배치, 표기, 문구, 색이 다름 | Figma로 확정. 안쪽 치수, 글꼴 크기, 모서리 반경, 그림자는 프로젝트 기본값. 수정 요청 메모에 적은 치수는 그 값 그대로 |
| Figma에만 그려진 조작 | Figma를 따름. 데모는 조작을 지우는 근거가 아닙니다 |
| 애매하거나 한쪽에만 있음 | 질의로 남김 |

수정 요청 메모는 기획이 Figma에 붙이는 메모입니다. 질의와 다릅니다.
조작은 정렬, 토글, 펼침처럼 화면 안에서 끝나는 동작입니다.
새 endpoint나 필드가 필요하면 질의로 남깁니다. 조작이 아니라 기능이기 때문입니다.
한쪽에만 있는 항목은 Figma에만 그려진 조작이 아니면 종류와 상관없이 질의로 남깁니다.
전달문에 없고 데모에서만 바뀐 것은 "전달 밖 변화" 표로 따로 모읍니다. 그 표의 줄은 전부 질의 후보입니다.
데모는 브라우저로 열어 목록 화면의 머리, 툴팁, 조건, 행을 직접 잽니다. Figma는 구역 프레임 캡처로 봅니다.
결과가 `Per Figma`, `Per demo`, `Per spec`, `Per capture`인 질의는 새 판이 오면 대조표로 다시 대조합니다.

**Incorrect 1 (한쪽 근거 자료를 통째로 채택해 Figma에만 있는 조작과 데모에만 있는 변화를 놓칩니다):**

<<< ../examples/material-compare-sources-item-by-item/01-incorrect.markdown

**Correct 1 (항목별 대조표와 전달 밖 변화 표로 처리를 한 줄씩 정합니다):**

<<< ../examples/material-compare-sources-item-by-item/02-correct.markdown
