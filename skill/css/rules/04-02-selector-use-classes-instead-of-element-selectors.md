---
title: Use Classes Instead of Element Selectors
titleKo: 요소 선택자 대신 클래스 지정
impact: MEDIUM
impactDescription: 태그를 바꿔도 스타일이 유지되도록 마크업을 클래스로 선택합니다
appliesWhen:
  - `p`, `h2`, `span`, `button` 같은 요소 선택자를 쓰려 할 때
  - `dangerouslySetInnerHTML`이나 Markdown 렌더러 출력을 스타일링할 때
reviewWith: naming-name-elements-and-modifiers-by-role
tags: selector, element-selectors, markup
---

## Use Classes Instead of Element Selectors

**Impact: MEDIUM (태그를 바꿔도 스타일이 유지되도록 마크업을 클래스로 선택합니다)**

우리가 렌더하는 마크업은 요소 선택자 대신 클래스로 지정합니다.
태그를 `div`에서 `section`으로 바꿔도 스타일이 사라지지 않아야 합니다.
`#id` 선택자도 쓰지 않고 클래스로 지정합니다.

### 판단 기준

```mermaid
flowchart LR
	q1{"우리가 렌더하는<br>마크업인가?"} -- 아니요 --> q2{"렌더러가 클래스 지정<br>API를 제공하는가?"} -- 아니요 --> r3("감싼 클래스 안에서만<br>요소 선택자")
	q1 -- 예 --> r1("클래스를 붙임")
	q2 -- 예 --> r2("렌더 함수 등<br>그 API로 클래스를 붙임")
```

`dangerouslySetInnerHTML`이나 클래스 지정 API가 없는 Markdown 렌더러나 에디터 출력이 마지막 갈래입니다.
`:first-child` 같은 구조 선택자도 같은 기준을 따릅니다.
예외에서도 최상위에 `h2 { }`를 선언하지 않습니다.
해당 스타일시트를 읽은 문서 전체에 적용되기 때문입니다.

### 예외의 지시

예외에는 stylelint의 지시를 남깁니다.
`selector-disallowed-list`가 `&` 바로 뒤의 요소 선택자를 막기 때문입니다.
예외 선택자가 하나면 `stylelint-disable-next-line`을 씁니다.
둘 이상이면 `stylelint-disable`과 `stylelint-enable` 쌍으로 감쌉니다.
규칙 이름 뒤에 `-- <마크업 출처>`처럼 직접 작성하지 않는 마크업이라는 근거를 함께 적습니다.

참고: [BEM 문서: 태그 선택자와 ID 선택자를 쓰지 않습니다](https://bem.info/en/methodology/css/#selectors),
[BEM FAQ: 전역 태그 규칙은 블록의 독립성을 깹니다](https://bem.info/en/methodology/faq/#why-shouldnt-i-use-a-css-reset),
[stylelint selector-max-id](https://stylelint.io/user-guide/rules/selector-max-id/).

**Incorrect 1 (우리가 렌더하는 마크업을 요소 선택자로 잡습니다):**

<<< ../examples/selector-use-classes-instead-of-element-selectors/01-incorrect-1.tsx

<<< ../examples/selector-use-classes-instead-of-element-selectors/01-incorrect-2.css

**Correct 1 (우리가 렌더하면 클래스를 붙입니다):**

<<< ../examples/selector-use-classes-instead-of-element-selectors/02-correct-1.tsx

<<< ../examples/selector-use-classes-instead-of-element-selectors/02-correct-2.css

**Incorrect 2 (요소 선택자를 최상위에 둡니다):**

<<< ../examples/selector-use-classes-instead-of-element-selectors/03-incorrect-1.tsx

<<< ../examples/selector-use-classes-instead-of-element-selectors/03-incorrect-2.css

**Correct 2 (마크업을 우리가 쓰지 않으면 감싼 클래스의 `{}` 블록 안에서 요소 선택자를 씁니다):**

<<< ../examples/selector-use-classes-instead-of-element-selectors/04-correct-1.tsx

<<< ../examples/selector-use-classes-instead-of-element-selectors/04-correct-2.css
