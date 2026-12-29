---
title: Assert the State Each Action Reaches
titleKo: 조작과 같은 사례에 두는 부품 상태 단언
impact: HIGH
impactDescription: 상호작용이 깨지면 부품이 렌더되더라도 테스트가 실패합니다
appliesWhen:
  - 부품 테스트에 클릭, 입력을 추가하거나 그 뒤의 단언을 바꿀 때
  - 제외: 조작 없이 렌더만 하는 사례의 프롭만 바꾸는 경우
tags: testing, component
---

## Assert the State Each Action Reaches

**Impact: HIGH (상호작용이 깨지면 부품이 렌더되더라도 테스트가 실패합니다)**

클릭이나 입력으로 만든 상태는 같은 사례의 끝에서 단언합니다.
단언 없는 조작은 상호작용이 깨져도 통과합니다.
상태를 재현할 뿐이기 때문입니다.
기대값은 구현에서 꺼내지 않고 부품 spec이나 디자인이 정한 계약에서 가져옵니다.
기대값의 출처는 `case-derive-expectations-from-independent-contracts`가 정합니다.

| 단언할 대상 | 확인하는 방법 |
| --- | --- |
| 부품 안의 상태 | 역할과 접근 가능한 이름으로 찾은 요소의 글, 값, 속성 |
| 팝업, dialog처럼 portal로 나간 요소 | 부품의 범위가 아니라 문서 전체에서 찾은 요소 |
| callback 호출과 인자 | mock 함수에 전달된 인자 |
| 조작 뒤에 늦게 나타나는 상태 | 조건이 맞을 때까지 기다리는 단언. 고정 시간으로 기다리지 않습니다 |

부품 사례에는 `Given`, `When`, `Then`을 쓰지 않습니다.
단계 표기는 `case-describe-one-observable-behavior`대로 integration, E2E 사례만 씁니다.
조작에 쓰는 도구는 `component-render-and-act-with-testing-library`가 정합니다.

참고: [Testing Library 문서: user-event](https://testing-library.com/docs/user-event/intro).

**Incorrect 1 (날짜를 선택하고도 callback이 호출됐는지 단언하지 않습니다):**

<<< ../examples/component-assert-the-state-each-action-reaches/01-incorrect.test.tsx

**Correct 1 (선택한 날짜가 callback에 전달됐는지 단언합니다):**

<<< ../examples/component-assert-the-state-each-action-reaches/02-correct.test.tsx
