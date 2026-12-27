---
title: Choose Single Components, Compound Components, and Variants Deliberately
titleKo: 공용 컴포넌트의 단일, 합성, 변형 구조 선택
impact: MEDIUM
impactDescription: 필요한 확장 범위에 맞춰 단순한 컴포넌트 구조를 선택합니다
appliesWhen:
  - 내보낸 공용 컴포넌트에 슬롯, 공개 부품, 공용 컨텍스트나 동작을 추가할 때
  - 반복되는 기본 설정이나 모드 API를 추가할 때
  - 공용 컴포넌트의 조립 구조를 재설계할 때
reviewWith: >-
  strategy-expose-only-assembled-compound-parts, strategy-avoid-boolean-prop-proliferation,
  strategy-prefer-children-over-render-props, screen-avoid-premature-abstraction
tags: strategy, composition, variants, components
---

## Choose Single Components, Compound Components, and Variants Deliberately

**Impact: MEDIUM (필요한 확장 범위에 맞춰 단순한 컴포넌트 구조를 선택합니다)**

공용 컴포넌트는 프롭스보다 구조를 먼저 선택하고 현재 필요한 단계까지만 적용합니다.

```mermaid
flowchart LR
	q1{"부품 조립이<br>필요한가?"} -- 아니요 --> r1("단일 컴포넌트")
	q1 -- 예 --> q2{"부품이 같은 상태,<br>동작을 읽는가?"} -- 아니요 --> r2("상태 없는 합성")
	q2 -- 예 --> r3("상태 있는 합성")
```

| 상황 | 구조 |
| --- | --- |
| 부품 조립이 필요 없음 | 단일 컴포넌트 |
| 부품을 조립하고 부품이 같은 상태, 동작을 읽지 않음 | 상태 없는 합성 |
| 부품을 조립하고 부품이 같은 상태, 동작을 읽음 | 상태 있는 합성. `Root`가 상태를 소유해 부품에 컨텍스트로 내립니다 |
| 같은 조합이 이미 여러 사용처에서 반복됨 | 상태 유무와 관계없이 그 조합을 이름 붙인 변형으로 감쌉니다 |

합성 진입 파일은 부품을 `{Root, Header, Body} as const` 객체 하나로 내보냅니다.
컨텍스트 객체는 프로바이더를 렌더하는 `Root` 파일에 선언합니다.
같은 폴더의 부품이 그 객체를 가져옵니다.
상태를 추가해도 사용처의 공개 이름은 유지합니다.

참고: [Kent C. Dodds: 합성 컴포넌트](https://kentcdodds.com/blog/compound-components-with-react-hooks),
[Kent C. Dodds: AHA 프로그래밍](https://kentcdodds.com/blog/aha-programming).

**Incorrect 1 (단일, 합성, 변형을 구분하지 않고 한 컴포넌트에 모두 구현합니다):**

<<< ../examples/strategy-choose-single-composition-compound-and-variants/01-incorrect.tsx

**Correct 1 (1단계. 확장이 필요 없으면 단일 컴포넌트로 둡니다):**

<<< ../examples/strategy-choose-single-composition-compound-and-variants/02-correct.tsx

**Correct (2단계. 사용처가 부품을 조립해야 하면 상태 없는 합성으로 엽니다):**

<<< ../examples/strategy-choose-single-composition-compound-and-variants/03-correct-1.txt

<<< ../examples/strategy-choose-single-composition-compound-and-variants/03-correct-2.tsx

<<< ../examples/strategy-choose-single-composition-compound-and-variants/03-correct-3.tsx

**Correct (3단계. 부품이 같은 상태를 읽으면 공개 이름을 그대로 두고 컨텍스트만 더합니다):**

<<< ../examples/strategy-choose-single-composition-compound-and-variants/04-correct.tsx

**Correct (4단계. 같은 조합이 반복되면 이름 붙인 변형으로 감쌉니다):**

<<< ../examples/strategy-choose-single-composition-compound-and-variants/05-correct.tsx
