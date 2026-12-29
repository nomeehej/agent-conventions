---
title: Give BE Cards a Figure
titleKo: BE 질의 카드의 화면 그림 첨부
impact: CRITICAL
impactDescription: 값 이름만 있는 질의를 읽은 사람이 화면의 어느 위치인지 떠올리지 못하는 일을 없앱니다
appliesWhen:
  - 답변자가 BE인 질의 카드를 쓸 때
  - 사용자가 BE 질의의 뜻을 모르겠다고 할 때
tags: question, be, figure, capture
---

## Give BE Cards a Figure

**Impact: CRITICAL (값 이름만 있는 질의를 읽은 사람이 화면의 어느 위치인지 떠올리지 못하는 일을 없앱니다)**

BE에게 묻는 카드는 화면의 위치에서 시작하고 질문 줄 바로 아래에 영역 표시 그림을 둡니다.
필드 이름으로 시작하는 질의는 BE도 기획도 읽지 못합니다.

### 구성

| 위치 | 내용 |
| --- | --- |
| 질문 | 화면에서 보이는 이름으로 묻는 한 줄. 필드 이름은 현재 값 행에 둠 |
| 그림 | 질문 줄 바로 아래. 대체 글에 위치와 자료를 적음. 예: `![Figma 12-08의 쿠폰 표 사용 현황 칸](img/coupon-list/question-usage-no-limit.png)` |
| 영향 범위 행 | 그 값이 보이는 구역과 구성 요소 번호. 예: `[Coupons table](#coupons-table) 3번 사용 현황` |
| 현재 값 행 | 지금 그리는 필드와 캡처 값 |
| `선택지` | 값의 뜻이 아니라 기준이나 표시 형식 |

### 유의 사항

- 그림 파일은 `img/<화면>/question-<질의 id>.png`에 둡니다. 표시 번호 1이 그 위치입니다.
- 그림을 다시 뜨는 명령은 `Sources`의 `그림 재생성 명령`에 둡니다.
- 값이 Figma에 없고 응답에만 있으면 그 응답 캡처를 그린 앱 화면을 씁니다. 캡처 날짜는 근거 행에 적습니다.
- 구현 전이라 앱 화면이 없으면 그 값이 들어갈 Figma 칸에 표시합니다.
  Figma에도 그 칸이 없으면 값이 속한 구역에 표시합니다.
- 사용자가 뜻을 모르겠다고 한 카드는 같은 id를 두고 내용을 다시 씁니다.
- 서버 값의 뜻은 spec에 있는 값이 캡처와 어긋날 때만 BE에게 묻습니다.
- spec에 없는 endpoint와 필드는 묻지 않고 `Expected from BE`에 제안합니다.

### 관련 규칙

- `writing-show-regions-as-marked-figma-figures`: 영역 표시 그림을 만드는 법
- `question-filter-what-needs-another-person`: 값의 뜻을 물을지

**Incorrect 1 (필드 이름과 내부 용어만 있어 화면의 어느 위치의 값인지 알 수 없습니다):**

<<< ../examples/question-give-be-cards-a-figure/01-incorrect.markdown [coupon-list.md]

**Correct 1 (화면의 위치, 영역 표시 그림, 현재 값, 추천이 있는 선택지로 씁니다):**

<<< ../examples/question-give-be-cards-a-figure/02-correct.markdown [coupon-list.md]
