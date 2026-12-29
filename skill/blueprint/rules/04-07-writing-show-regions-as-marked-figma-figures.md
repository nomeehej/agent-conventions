---
title: Show Regions as Marked Figma Figures
titleKo: 영역 표시 그림으로 구역 설명
impact: HIGH
impactDescription: 손으로 그린 화면 모양 대신 Figma에서 뜬 영역 표시 그림을 구역마다 넣어 그림과 구성 요소 표를 같은 번호로 읽게 하고 그림을 손으로 고치는 비용을 없앱니다
appliesWhen:
  - 설계서에서 화면 모양이나 질의 위치를 그림으로 보여 줄 때
  - 화면 모양을 글자나 표로 손수 그리려 할 때
  - Figma 판이 바뀌어 설계서의 그림을 다시 뜰 때
tags: writing, figure, figma, capture
---

## Show Regions as Marked Figma Figures

**Impact: HIGH (손으로 그린 화면 모양 대신 Figma에서 뜬 영역 표시 그림을 구역마다 넣어 그림과 구성 요소 표를 같은 번호로 읽게 하고 그림을 손으로 고치는 비용을 없앱니다)**

구역 중분류마다 그 구역의 Figma 그림 하나를 넣고 구성 요소 표의 `번호`를 그림의 표시 번호와 맞춥니다.
그림의 기준은 Figma입니다. 설계서는 구현 전에 쓰기 때문입니다.
화면 모양을 글자로 그리지 않습니다. 손으로 그린 모양은 Figma가 바뀔 때마다 손으로 고쳐야 하기 때문입니다.

| 항목 | 쓰는 법 |
| --- | --- |
| 그림 줄 | Markdown 그림 한 줄. `![Figma 12-08의 조건 줄](img/coupon-list/figma-filter.png)`. 이름 줄 없음 |
| 대체 글 | 그림이 보여 주는 구역과 자료의 날짜 |
| 경로 | 설계서 파일을 기준으로 한 상대 경로 |
| 자리 | 구역 중분류의 설명 문단 뒤, `<구역> 구성 요소` 표 앞 |
| 표시 | Figma node 경계에서 계산. 상자를 손으로 그리지 않음 |
| 만드는 법 | `figma-capture.mjs <저장 경로> <프레임> <1번 node> ...`. `+` 붙은 node는 표시 없이 자르는 범위에만 |
| 파일 | `docs/design/img/<화면>/figma-<구역>.png`. 질의 그림은 `img/<화면>/question-<질의 id>.png` |
| 다시 뜨기 | 명령 전부를 `Sources`의 `그림 재생성 명령`에 `bash` 코드 블록으로 한 줄씩 |
| 그림 속 값 | 예시 값. 모양의 기준은 Figma |

### 유의 사항

- 앱 화면 캡처를 구역 그림으로 쓰지 않습니다.
- 토큰은 git 밖 파일에서 읽고 출력에 찍지 않습니다.
- node 경계가 보이는 영역보다 크면 숨은 레이어 때문입니다. 그림을 보고 안쪽 node로 바꿉니다.
- Figma에 없는 상태(대기, 빈 값, 실패)는 그 상태를 그린 Figma 프레임이 있을 때만 그림을 둡니다. 없으면 표로만 씁니다.

### 관련 규칙

- `question-give-be-cards-a-figure`: BE에게 묻는 질의의 질문 줄 아래에 두는 그림
- `writing-draw-flows-with-mermaid-and-trees-as-text`: 화면 모양이 아닌 흐름과 트리

**Incorrect 1 (화면 모양을 글자로 그려 Figma가 바뀔 때마다 손으로 고쳐야 하고 구성 요소 표와 번호가 이어지지 않습니다):**

<<< ../examples/writing-show-regions-as-marked-figma-figures/01-incorrect.markdown

**Correct 1 (영역 표시 그림을 넣고 같은 번호의 구성 요소 표를 붙입니다):**

<<< ../examples/writing-show-regions-as-marked-figma-figures/02-correct.markdown

**Incorrect 2 (그림을 넣지 않고 경로만 글자로 적고 다시 뜨는 명령을 구역 절에 둡니다):**

<<< ../examples/writing-show-regions-as-marked-figma-figures/03-incorrect.markdown

**Correct 2 (구역 절에는 그림 한 줄만 두고 명령은 `Sources`에 모읍니다):**

<<< ../examples/writing-show-regions-as-marked-figma-figures/04-correct-1.markdown [Filter bar]

<<< ../examples/writing-show-regions-as-marked-figma-figures/04-correct-2.markdown [Sources]

**Correct (Figma 프레임을 받아 node 경계로 표시를 계산해 그림에 그려 넣습니다. 프로젝트의 `script/blueprint/`에 복사합니다):**

<<< ../examples/writing-show-regions-as-marked-figma-figures/05-correct.mjs
