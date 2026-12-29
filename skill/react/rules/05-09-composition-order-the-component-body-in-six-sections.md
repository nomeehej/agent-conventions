---
title: Order the Component Body in Six Sections
titleKo: 컴포넌트 본문의 여섯 구획
impact: HIGH
impactDescription: 컴포넌트마다 상태, 조회, 핸들러, 화면의 값을 같은 자리에서 찾습니다
appliesWhen:
  - 컴포넌트나 훅의 본문에 훅, 값, 핸들러, 이펙트를 추가하거나 자리를 옮길 때
  - 본문 선언이 아래 선언을 참조해 순서를 다시 잡을 때
  - 컴포넌트 본문에 지역 함수나 이름 붙인 판정을 둘 때
reviewWith: screen-keep-derived-values-close, events-run-user-actions-in-handlers-not-effects, comment/place-put-one-box-on-each-component-section
tags: composition, ordering
---

## Order the Component Body in Six Sections

**Impact: HIGH (컴포넌트마다 상태, 조회, 핸들러, 화면의 값을 같은 자리에서 찾습니다)**

컴포넌트 본문은 외부 값, 상태, 조회, 조회 결과, 핸들러, 화면의 여섯 구획 순서로 작성합니다.
상태와 API 호출이 섞이면 이 컴포넌트가 무엇을 조회하는지 한눈에 볼 수 없기 때문입니다.
해당하는 선언이 없는 구획은 건너뜁니다.

### 구성

| 순서 | 구획 | 두는 선언 |
| --- | --- | --- |
| 1 | 외부 값 | 번역, 라우터, 쿼리 클라이언트를 읽는 훅 |
| 2 | 상태 | `useState`, `useRef`, 컨텍스트, 스토어, URL 상태, 조회의 입력이 되는 값 |
| 3 | 조회 | 쿼리와 mutation의 훅. API 호출만 둡니다 |
| 4 | 조회 결과 | 조회 결과로 만들고 핸들러나 이펙트도 읽는 상태와 값. 대부분의 컴포넌트에는 없습니다 |
| 5 | 핸들러 | `handle*` 함수와 `useEffectEvent`. 이펙트는 그 바로 아래에 둡니다 |
| 6 | 화면 | JSX만 읽는 값과 함수, 이른 반환, JSX |

### 판단 기준

| 대상 | 위치 |
| --- | --- |
| 조회 결과로 만들고 JSX만 읽는 값 | 화면 구획에 둡니다 |
| 조회 결과로 만들지 않고 핸들러나 이펙트가 읽는 값 | 핸들러 구획에서 처음 읽는 자리의 바로 위에 둡니다 |
| 다른 조회의 입력이 되는 조회 결과 | 다음 조회의 인자로 바로 적습니다. 이름이 필요한 경우만 두 조회의 사이에 둡니다 |
| 커스텀 훅의 호출 | 반환하는 것에 따라 상태나 조회의 구획에 둡니다 |
| 커스텀 훅의 본문 | 같은 순서를 따릅니다. 화면 구획에는 반환값만 둡니다 |

### 유의 사항

- 렌더 중에 읽는 값은 읽는 자리보다 위에서 선언합니다. 이펙트의 의존성 배열도 그 줄에서 평가됩니다.
- 이른 반환은 모든 훅의 뒤에 두어 렌더마다 훅의 호출 개수를 유지합니다.
- 값에 이름을 붙일지는 `screen-keep-derived-values-close`가 정합니다. 이 규칙은 붙인 이름의 자리를 정합니다.

참고: [React 문서: 훅 규칙, 조건부 반환 뒤에서 훅을 부르지
않습니다](https://react.dev/reference/rules/rules-of-hooks#only-call-hooks-at-the-top-level).

**Incorrect 1 (상태와 핸들러가 흩어지고 이펙트가 아래 선언을 의존성으로 참조합니다):**

<<< ../examples/composition-order-the-component-body-in-six-sections/01-incorrect.tsx

**Correct 1 (상태, 핸들러, 이펙트, 화면의 순서로 둡니다):**

<<< ../examples/composition-order-the-component-body-in-six-sections/02-correct.tsx

**Incorrect 2 (반환에서만 읽는 판정을 상태 구획에 둡니다):**

<<< ../examples/composition-order-the-component-body-in-six-sections/03-incorrect.tsx

**Correct 2 (판정을 화면 구획에 둡니다):**

<<< ../examples/composition-order-the-component-body-in-six-sections/04-correct.tsx

**Incorrect 3 (조회의 위아래에 외부 값, 상태, 조회 결과가 섞입니다):**

<<< ../examples/composition-order-the-component-body-in-six-sections/05-incorrect.tsx

**Correct 3 (여섯 구획을 순서대로 둡니다):**

<<< ../examples/composition-order-the-component-body-in-six-sections/06-correct.tsx
