---
title: Render JSX Branches With Explicit Conditions
titleKo: JSX 분기별 `&&` 조건 표기와 삼항 제한
impact: HIGH
impactDescription: 각 요소 바로 앞에 표시 조건이 남아 화면 분기를 바로 읽을 수 있습니다
appliesWhen:
  - JSX 안에 조건부 렌더링을 추가하거나 조건식을 바꿀 때
  - 기존 JSX 삼항이나 `조건 && …`을 넣거나 뺄 때
tags: composition, jsx
---

## Render JSX Branches With Explicit Conditions

**Impact: HIGH (각 요소 바로 앞에 표시 조건이 남아 화면 분기를 바로 읽을 수 있습니다)**

JSX 분기는 각 요소 바로 앞에 표시 조건이 드러나도록 적습니다.
삼항은 둘째 요소의 표시 조건을 `?` 앞 조건의 반대로만 남깁니다.
그래서 읽는 쪽이 조건을 뒤집어 읽어야 합니다.

```mermaid
flowchart LR
	q1{"조건에 따라 JSX 자식으로<br>선택하는 대상이 요소인가?"} -- 예 --> q2{"컴포넌트 전체를<br>표시하지 않는가?"} -- 아니요 --> r3("분기마다 && 를 따로")
	q1 -- 아니요 --> r1("값 하나, 프롭 요소 하나는 삼항")
	q2 -- 예 --> r2("이른 반환으로 null")
```

| 표현할 내용 | 형태 |
| --- | --- |
| 조건에 따라 JSX 자식 자리에 요소를 표시함 | 분기마다 `&&`를 따로 씁니다. 참, 거짓 요소를 삼항 하나로 묶지 않습니다 |
| 컴포넌트 전체를 표시하지 않음 | `&&` 대신 이른 반환으로 `null`을 반환합니다 |
| 문자열, 숫자 같은 값 하나나 프롭으로 넘기는 요소 하나를 선택함. `endIcon={isOpen ? <ChevronUp /> : <ChevronDown />}`이 그 예 | 이때만 삼항을 씁니다 |

서로 다른 분기는 같은 판별값을 기준으로 조건이 겹치지 않게 적습니다.
`&&` 왼쪽에는 숫자를 두지 않고 길이, 개수는 비교식으로 바꿉니다.
거짓으로 평가되는 `0`과 `NaN`도 화면에 그대로 렌더됩니다.
숨긴 하위 트리의 상태를 보존해야 하면 `composition-use-activity-only-to-preserve-mounted-subtrees`를 따릅니다.

참고: [React 문서: 논리 AND 연산자와 숫자 `0`
함정](https://react.dev/learn/conditional-rendering#logical-and-operator-).

**Incorrect 1 (JSX 두 분기를 삼항 하나로 묶습니다):**

<<< ../examples/composition-render-one-branch-with-and/01-incorrect.tsx

**Correct 1 (각 JSX 요소 앞에 표시 조건을 둡니다):**

<<< ../examples/composition-render-one-branch-with-and/02-correct.tsx

**Incorrect 2 (`&&` 왼쪽에 숫자를 둬서 `0`이 렌더됩니다):**

<<< ../examples/composition-render-one-branch-with-and/03-incorrect.tsx

**Correct 2 (`&&` 왼쪽에 불리언 비교식을 씁니다):**

<<< ../examples/composition-render-one-branch-with-and/04-correct.tsx

**Incorrect 3 (컴포넌트 전체를 표시하지 않을 때 `&&`를 씁니다):**

<<< ../examples/composition-render-one-branch-with-and/05-incorrect.tsx

**Correct 3 (컴포넌트 전체를 표시하지 않으면 이른 반환으로 끝냅니다):**

<<< ../examples/composition-render-one-branch-with-and/06-correct.tsx

**Correct (프롭 값 하나는 삼항으로 선택합니다):**

<<< ../examples/composition-render-one-branch-with-and/07-correct.tsx
