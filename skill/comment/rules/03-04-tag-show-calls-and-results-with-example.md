---
title: Show Calls and Results With @example
titleKo: 호출과 결과를 적는 `@example`
impact: MEDIUM
impactDescription: 경계값의 결과를 구현을 읽지 않고 확인합니다
appliesWhen:
  - 여러 곳에서 부르는 포매터, 파서, 변환 함수를 추가하거나 결과를 바꿀 때
requiresSelected: tag-write-facts-on-tag-lines
tags: comments, tags, examples
---

## Show Calls and Results With @example

**Impact: MEDIUM (경계값의 결과를 구현을 읽지 않고 확인합니다)**

여러 곳에서 부르는 값 함수에는 호출과 결과를 `@example`로 적습니다.
반올림과 빈 값의 결과는 문장보다 예시가 정확하기 때문입니다.

| 항목 | 기준 |
| --- | --- |
| 형식 | `(인자) → 결과`. 함수의 이름은 적지 않습니다 |
| 개수 | 예시마다 한 줄씩 네 줄까지입니다 |
| 값 | 하나 이상은 `0`, 빈 문자열, `null` 같은 경계값입니다 |
| 결과 | 문자열은 따옴표로 감싸고, 객체는 코드의 형식으로 적습니다 |

- 같은 값을 단위 테스트에도 둡니다. 구현이 바뀌어 예시가 틀리면 테스트가 실패합니다.
- 화살표 `→`는 `@example`에만 씁니다.

참고: [JSDoc: @example](https://jsdoc.app/tags-example),
[Go 블로그: 테스트로 실행되는 예시](https://go.dev/blog/examples).

**Incorrect 1 (반올림과 빈 값의 결과를 알 수 없습니다):**

<<< ../examples/tag-show-calls-and-results-with-example/01-incorrect.ts

**Correct 1 (경계값의 결과를 적고 단위 테스트에 같은 값을 둡니다):**

<<< ../examples/tag-show-calls-and-results-with-example/02-correct-1.ts

<<< ../examples/tag-show-calls-and-results-with-example/02-correct-2.test.ts
