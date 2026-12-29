---
title: Put One Box on Each Component Section
titleKo: 컴포넌트의 구획마다 두는 상자 하나
impact: HIGH
impactDescription: 상태, 조회, 핸들러, 화면을 구획마다 한 번에 읽습니다
appliesWhen:
  - 컴포넌트나 훅 안의 상태, ref, 조회, 핸들러, 이펙트를 추가하거나 바꿀 때
  - `return`이 표시하는 화면의 구역을 추가하거나 바꿀 때
requiresSelected: place-write-comments-only-in-boxes, shape-write-one-name-on-one-row
tags: comments, boxes, components
---

## Put One Box on Each Component Section

**Impact: HIGH (상태, 조회, 핸들러, 화면을 구획마다 한 번에 읽습니다)**

컴포넌트와 훅의 본문은 구획마다 상자를 하나씩, 다섯까지 둡니다.
훅과 핸들러마다 상자를 두면 본문의 흐름이 끊기기 때문입니다.
상자는 구획의 첫 선언 바로 위에 두고, 그 구획에서 선언한 이름만 적습니다.

### 구성

| 구획 | 제목의 예 | 이름 줄 |
| --- | --- | --- |
| 외부 값 | 상자를 두지 않습니다 | 번역, 라우터, 클라이언트가 해당합니다 |
| 상태 | 주문 목록의 상태 | 상태, ref, 컨텍스트, 조회의 입력이 되는 값마다 한 줄 |
| 조회 | 주문 목록의 조회 | API 호출마다 한 줄 |
| 조회 결과 | 주문 목록의 조회 결과 | 조회 결과로 만들고 핸들러나 이펙트도 읽는 상태와 값마다 한 줄 |
| 핸들러 | 주문 목록의 핸들러 | 핸들러와 이펙트, 핸들러 구획에 둔 값마다 한 줄 |
| 화면 | 주문 목록의 화면 구성 | JSX만 읽는 값과 함수를 먼저, 화면의 구역을 뒤에 적습니다 |

화면의 구역은 컴포넌트나 클래스의 이름으로 적습니다.

### 판단 기준

| 조건 | 처리 |
| --- | --- |
| 구획의 모든 이름이 스스로 설명되는 경우 | 그 구획의 상자를 두지 않습니다 |
| 설명할 값과 함수가 없고 구역이 하나뿐인 화면인 경우 | 화면 구성 상자를 두지 않습니다 |
| 구획 하나에 상자가 둘 이상 필요한 경우 | 컴포넌트를 나눕니다 |

- 컴포넌트가 하는 일은 선언 위의 상자에 적습니다. `place-put-a-box-on-every-declaration`이 정합니다.
- 핸들러의 주의할 사실은 핸들러 상자의 `@caution`에 적습니다.

**Incorrect 1 (상태와 ref에 상자를 따로 두어 구획 하나에 상자가 둘입니다):**

<<< ../examples/place-put-one-box-on-each-component-section/01-incorrect.tsx

**Correct 1 (구획마다 상자 하나를 두고 이름마다 한 줄을 적습니다):**

<<< ../examples/place-put-one-box-on-each-component-section/02-correct.tsx

**Incorrect 2 (조회의 상자에 상태와 조회 결과의 이름을 함께 적습니다):**

<<< ../examples/place-put-one-box-on-each-component-section/03-incorrect.tsx

**Correct 2 (구획마다 그 구획에서 선언한 이름만 적습니다):**

<<< ../examples/place-put-one-box-on-each-component-section/04-correct.tsx
