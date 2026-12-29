---
title: Record Responsive Behavior by Width
titleKo: 폭별 화면 동작
impact: MEDIUM
impactDescription: 폭에 따라 구역이 어떻게 바뀌는지 구현하는 쪽이 추측하는 일을 막습니다
appliesWhen:
  - 폭에 따라 구역의 열, 배치, 동작이 달라지는 요구를 화면 설계서에 적을 때
  - 제외: 지원하는 모든 폭에서 구역이 같은 경우
tags: structure, responsive, width
---

## Record Responsive Behavior by Width

**Impact: MEDIUM (폭에 따라 구역이 어떻게 바뀌는지 구현하는 쪽이 추측하는 일을 막습니다)**

화면 설계서는 폭에 따라 구역이 바뀔 때만 `Screen`에 `Responsive` 중분류를 두고 `폭별 배치` 표를 적습니다.
지원 폭은 `project.md`의 `Constraints`에 적고 `Responsive`는 그 지원 폭 안에서만 적습니다.
폭마다 구역이 어떻게 바뀌는지 적지 않으면 구현하는 쪽이 경계와 모양을 추측하기 때문입니다.

### 구성

| 칸 | 쓰는 법 |
| --- | --- |
| 폭 | 구역이 같은 모양인 폭 범위. `1280px 이상`, `1024px 이상 1280px 미만`처럼 범위로 적음 |
| 구역 | 바뀌는 구역. `[Usage table](#usage-table)`처럼 이름으로 가리킴 |
| 배치 | 그 폭에서 달라지는 열, 배치, 동작. 숨기는 열은 이름으로 적음 |

지원 폭은 `관련 정의`에서 `[project.md Constraints](project.md#constraints)`로 가리킵니다.

### 판단 기준

| 상황 | 처리 |
| --- | --- |
| 지원하는 모든 폭에서 구역이 같음 | `Responsive`를 두지 않음 |
| 폭에 따라 구역의 열, 배치, 동작이 달라짐 | `폭별 배치` 표에 폭 범위마다 바뀌는 구역별 한 행 |

### 유의 사항

- 폭은 기기 이름이 아니라 폭 범위입니다.
- 범위끼리 겹치지 않습니다.
- 범위가 지원 폭 전체를 덮습니다.
- 숨기는 열이나 접는 구역은 이름으로 적습니다.
- 숨긴 값을 볼 수 있는 곳도 함께 적습니다.
- 근거 자료에 없는 폭 경계는 지어내지 않습니다.
- 그런 경계는 `question-filter-what-needs-another-person`에 따라 질의로 남깁니다.

### 관련 규칙

- `structure-record-constraints-in-the-project-file`: 지원 폭을 적는 `Constraints`
- `structure-order-screen-docs-for-two-readers`: `Responsive`를 `Screen`에 두는 기준

참고: [MDN: 반응형](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design).

**Incorrect 1 (설명 문단에 좁은 화면에서도 잘 보이게 한다고만 적어 폭 경계와 바뀌는 열을 구현하는 쪽이 추측합니다):**

<<< ../examples/structure-record-responsive-behavior-by-width/01-incorrect.markdown [coupon-usage.md]

**Correct 1 (폭 범위마다 바뀌는 구역과 숨기는 열의 이름, 숨긴 값을 볼 곳을 표로 적습니다):**

<<< ../examples/structure-record-responsive-behavior-by-width/02-correct.markdown [coupon-usage.md]
