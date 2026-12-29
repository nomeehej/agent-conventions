---
title: Write Facts on Tag Lines
titleKo: 태그 줄에 적는 사실
impact: HIGH
impactDescription: 제약과 주의할 사실을 본문의 문장에서 찾지 않아도 됩니다
appliesWhen:
  - 함수, 컴포넌트, 훅의 하는 일을 상자에 적을 때
  - 제약, 주의, 없어질 사실을 상자에 적을 때
requiresSelected: shape-lay-out-a-box-as-title-rows-and-tags
tags: comments, tags
---

## Write Facts on Tag Lines

**Impact: HIGH (제약과 주의할 사실을 본문의 문장에서 찾지 않아도 됩니다)**

하는 일, 제약, 주의는 문장으로 이어 적지 않고 태그마다 한 줄로 적습니다.
태그를 보고 필요한 사실만 찾아 읽을 수 있습니다.

### 구성

| 태그 | 적는 내용 |
| --- | --- |
| `@desc` | 선언이 하는 일의 한 문장. 함수, 컴포넌트, 훅, service, 쿼리의 상자에 반드시 적습니다 |
| `@example` | 호출과 결과. `tag-show-calls-and-results-with-example`이 정합니다 |
| `@constraint` | 기획, 결정, 외부 API가 정해서 코드가 따르는 조건 |
| `@caution` | 모르고 고치면 다른 곳이 깨지는 사실 |
| `@exception` | 규칙의 예외와 근거. `tag-justify-exceptions-with-a-checkable-reason`이 정합니다 |
| `@temporary` | 없어질 사실과 지울 조건 |
| `@ref` | 근거가 있는 기록의 ID. `tag-point-to-records-with-ref`가 정합니다 |

### 유의 사항

- `@desc`는 처음에, `@ref`는 끝에 둡니다.
- 태그 한 줄에는 한 문장을 적습니다. 사실이 둘이면 같은 태그를 두 줄 적습니다.
- `@desc`와 `@ref`는 상자마다 한 줄입니다.
- `@desc`에는 제목에 없는 사실을 적습니다. 예: 기준, 순서, 반환하는 값.
- 이 일곱 태그만 씁니다. 타입으로 알 수 있는 `@param`과 `@returns`는 쓰지 않습니다.
- 태그의 이름은 주석의 언어와 관계없이 영어로 적습니다.

참고: [JSDoc: @description과 @desc](https://jsdoc.app/tags-description).

**Incorrect 1 (하는 일, 제약, 없어질 사실을 문장으로 이어 적습니다):**

<<< ../examples/tag-write-facts-on-tag-lines/01-incorrect.ts

**Correct 1 (사실마다 태그 한 줄을 적습니다):**

<<< ../examples/tag-write-facts-on-tag-lines/02-correct.ts
