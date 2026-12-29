---
title: Put at Most Four Boxes in a Component
titleKo: 컴포넌트와 훅 안의 상자 넷
impact: HIGH
impactDescription: 상태, 조회, 핸들러, 화면 구역을 묶음마다 한 번에 읽습니다
appliesWhen:
  - 컴포넌트나 훅 안의 상태, ref, 조회, 핸들러, 이펙트를 추가하거나 바꿀 때
  - `return`이 표시하는 화면의 구역을 추가하거나 바꿀 때
requiresSelected: place-write-comments-only-in-boxes, shape-write-one-name-on-one-row
tags: comments, boxes, components
---

## Put at Most Four Boxes in a Component

**Impact: HIGH (상태, 조회, 핸들러, 화면 구역을 묶음마다 한 번에 읽습니다)**

컴포넌트와 훅의 본문에는 상태, 조회, 핸들러, 화면의 상자를 하나씩 넷까지 둡니다.
훅과 핸들러마다 상자를 두면 본문의 흐름이 끊기기 때문입니다.

### 구성

| 위치 | 제목의 예 | 이름 줄 |
| --- | --- | --- |
| 상태와 ref의 위 | 주문 목록의 상태 | 상태와 ref마다 한 줄 |
| 조회의 위 | 주문 목록의 조회 | 조회마다 한 줄 |
| 핸들러와 이펙트의 위 | 주문 목록의 핸들러 | 핸들러와 이펙트마다 한 줄 |
| `return`의 위 | 주문 목록의 화면 구성 | 화면의 구역마다 한 줄. 컴포넌트나 클래스의 이름으로 적습니다 |

### 판단 기준

| 조건 | 처리 |
| --- | --- |
| 묶음의 모든 이름이 스스로 설명되는 경우 | 그 묶음의 상자를 두지 않습니다 |
| 구역이 하나뿐인 화면인 경우 | 화면 구성 상자를 두지 않습니다 |
| 화면의 문구나 태그로 구역을 알 수 있는 경우 | 그 구역의 줄은 적지 않습니다 |
| 상자가 넷으로 부족한 경우 | 컴포넌트를 나눕니다 |

- 컴포넌트가 하는 일은 선언 위의 상자에 적습니다. `place-put-a-box-on-every-declaration`이 정합니다.
- 핸들러의 주의할 사실은 핸들러 상자의 `@caution`에 적습니다.

**Incorrect 1 (상태, ref, 조회, 핸들러마다 상자를 두어 다섯 개가 됩니다):**

<<< ../examples/place-put-at-most-four-boxes-in-a-component/01-incorrect.tsx

**Correct 1 (묶음마다 상자 하나를 두고 이름마다 한 줄을 적습니다):**

<<< ../examples/place-put-at-most-four-boxes-in-a-component/02-correct.tsx
