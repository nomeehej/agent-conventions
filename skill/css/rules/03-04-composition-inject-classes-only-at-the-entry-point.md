---
title: Inject Classes Only at the Component Entry Point
titleKo: 컴포넌트 진입점 한 곳의 외부 클래스 주입
impact: HIGH
impactDescription: 클래스 주입을 한 곳으로 제한해 사용처가 내부 구조에 의존하지 않게 합니다
appliesWhen:
  - 우리가 만든 컴포넌트에 `className`이나 클래스 관련 프롭을 추가할 때
  - 우리가 만든 컴포넌트 내부 노드의 모양을 화면마다 다르게 해야 할 때
  - 제외: 기존 CSS 최상위 블록 아래 외부 라이브러리 선택자만 고치는 경우
reviewWith: >-
  ownership-use-foreign-classes-only-under-your-own-root, ownership-change-other-owners-through-their-api,
  composition-do-not-add-wrapper-elements-for-styling
tags: components, entry-point, class-props
---

## Inject Classes Only at the Component Entry Point

**Impact: HIGH (클래스 주입을 한 곳으로 제한해 사용처가 내부 구조에 의존하지 않게 합니다)**

우리가 만든 컴포넌트는 레이어와 무관하게 **최상위 진입점 한 곳**에서만 외부 클래스를 받습니다.
내부 노드의 클래스 주입 지점을 늘리면 사용처가 컴포넌트 구조에 의존하게 됩니다.

### 사용처가 바꾸는 자리

```mermaid
flowchart LR
	q1{"최상위의 배치, 여백,<br>크기를 바꾸는가?"} -- 예 --> r1("받은 className을<br>자기 최상위 클래스와 합침")
	q1 -- 아니요 --> q2{"여러 사용처에서<br>같은 내부 모양인가?"}
	q2 -- 예 --> r2("variant 프롭을 받아<br>필요한 노드마다 수정자")
	q2 -- 아니요 --> r3("다른 소유자 API 규칙의<br>순서로 판단")
```

| 사용처가 바꾸려는 것 | 방법 |
| --- | --- |
| 최상위의 배치, 여백, 크기 | 받은 `className`을 자기 최상위 클래스와 `clsx()`로 합칩니다 |
| 여러 사용처에서 같게 반복되는 내부 모양 | `variant` 프롭을 받고 헤더나 본문 등 필요한 노드마다 수정자를 붙입니다 |
| 한 곳만의 내부 모양 | `ownership-change-other-owners-through-their-api`의 순서를 따릅니다 |

### 금지하는 형태

| 금지하는 형태 | 이유 또는 예외 |
| --- | --- |
| `headerClassName`, `itemClassName` 같은 내부 클래스 프롭 | 내부 구조가 바뀌면 사용처도 함께 깨집니다 |
| 받은 `className`을 내부 노드에 전달함 | 클래스 주입은 최상위까지만 허용합니다 |
| 최상위 수정자로 내부를 결합해 선택함 | 자손이 조상 구조에 의존합니다. 조상의 DOM 상태를 전달할 때만 `selector-nest-dom-state-in-the-owning-block`에 따라 결합자 하나를 씁니다 |

`className`을 받지 않는 컴포넌트는 `composition-do-not-add-wrapper-elements-for-styling`을 따릅니다.

참고: [BEM 문서: 위치는 부모 블록이 정합니다](https://bem.info/en/methodology/css/#external-geometry-and-positioning),
[BEM 문서: 블록 안에 블록을 둘 때 위치는 부모의 요소로 정합니다](https://bem.info/en/methodology/block-modification/).

**Incorrect 1 (내부 노드마다 클래스 프롭을 열어 주입 지점을 늘립니다):**

<<< ../examples/composition-inject-classes-only-at-the-entry-point/01-incorrect.tsx

**Correct 1 (클래스 프롭은 최상위 `className` 하나로 두고 내부는 `variant`로 엽니다):**

<<< ../examples/composition-inject-classes-only-at-the-entry-point/02-correct.tsx

**Incorrect 2 (받은 `className`을 내부 노드로 넘깁니다):**

<<< ../examples/composition-inject-classes-only-at-the-entry-point/03-incorrect.tsx

**Correct 2 (`className`은 최상위 클래스와 합치고 변형은 필요한 노드마다 수정자로 붙입니다):**

<<< ../examples/composition-inject-classes-only-at-the-entry-point/04-correct.tsx

**Correct (수정자 선언은 소유자 CSS에 둡니다):**

<<< ../examples/composition-inject-classes-only-at-the-entry-point/05-correct.css

**Correct (사용처는 최상위 스타일만 주고 내부 의도는 프롭으로 넘깁니다):**

<<< ../examples/composition-inject-classes-only-at-the-entry-point/06-correct-1.tsx

<<< ../examples/composition-inject-classes-only-at-the-entry-point/06-correct-2.css
