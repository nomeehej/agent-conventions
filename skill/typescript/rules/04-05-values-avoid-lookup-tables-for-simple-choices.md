---
title: Avoid Lookup Tables for Simple Value Choices
titleKo: 한 곳에서 쓸 값을 위한 조회표 제한
impact: HIGH
impactDescription: 값과 선택 조건이 사용처에 함께 남아 선택 기준을 바로 읽을 수 있습니다
appliesWhen:
  - 상태나 `variant`에 따라 쓸 값 하나를 선택하는 객체, Map을 추가, 변경할 때
  - 조회표의 키로 프롭이나 상태를 읽어 값을 넘기는 코드를 추가, 변경할 때
requiresSelected: docs-justify-convention-exceptions-with-a-reason-comment
tags: values, lookup, mapping
---

## Avoid Lookup Tables for Simple Value Choices

**Impact: HIGH (값과 선택 조건이 사용처에 함께 남아 선택 기준을 바로 읽을 수 있습니다)**

한 곳에서 쓸 값을 선택하려고 객체나 `Map`으로 조회표를 만들지 않습니다.
같은 값은 그대로 넘기고 값이 달라질 때만 사용처에서 조건으로 선택합니다.

```mermaid
flowchart LR
	q1{"자리마다 값이<br>달라지는가?"} -- 예 --> q2{"대응 관계 자체가<br>도메인, 외부 계약인가?"} -- 예 --> r2("근거를 적고 조회표를 둠")
	q1 -- 아니요 --> r1("같은 값을 그대로 넘김")
	q2 -- 아니요 --> r3("사용처에서 조건으로 선택")
```

| 상황 | 처리 |
| --- | --- |
| 여러 키의 대응 관계 자체가 도메인이나 외부 계약임 | 이때만 조회표를 두고 선언 바로 위에 그 근거를 적습니다 |
| 외부 코드 값(API 코드, URL 값)의 대응 | 계약으로 봅니다 |
| 라벨, 아이콘, 색의 대응 | 계약으로 보지 않습니다 |
| 대응이 계약이 아니고 분기가 셋 이상임 | `return`으로 끝나는 함수를 씁니다(`functions-extract-helpers-only-when-the-boundary-is-real`) |
| 같은 대응을 둘 이상의 사용처가 읽음 | 경계에서 한 번 정해 필드로 전달합니다(`values-decide-once-and-carry-the-result`) |

참고: [Carson Gross: Locality of Behaviour](https://htmx.org/essays/locality-of-behaviour/).

**Incorrect 1 (한 곳의 프롭 값을 선택하려고 조회표를 만듭니다):**

<<< ../examples/values-avoid-lookup-tables-for-simple-choices/01-incorrect.tsx

**Correct 1 (값이 달라지는 조건을 사용처에 적습니다):**

<<< ../examples/values-avoid-lookup-tables-for-simple-choices/02-correct.tsx

**Incorrect 2 (계약 조회표를 근거 없이 둡니다):**

<<< ../examples/values-avoid-lookup-tables-for-simple-choices/03-incorrect.ts

**Correct 2 (외부 코드와 화면 상태의 대응 관계가 계약이면 이유를 남기고 조회표를 둡니다):**

<<< ../examples/values-avoid-lookup-tables-for-simple-choices/04-correct.ts
