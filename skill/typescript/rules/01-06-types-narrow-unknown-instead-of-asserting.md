---
title: Narrow `unknown` Instead of Asserting
titleKo: 타입 단언 대신 `unknown` 좁히기
impact: HIGH
impactDescription: 컴파일을 통과시키려고 타입 검사를 끄는 자리가 남지 않습니다
appliesWhen:
  - `as` 단언, `!` `null` 아님 단언, `any`, `@ts-expect-error`를 추가, 변경, 제거할 때
  - 앱 밖에서 들어온 값을 타입 붙여 쓰기 시작할 때
  - 제외: 검증된 내부 값에 `as const`나 `satisfies`만 적용하는 경우
reviewWith: docs-justify-convention-exceptions-with-a-reason-comment, tooling-configure-biome-to-enforce-these-rules
tags: types, safety
---

## Narrow `unknown` Instead of Asserting

**Impact: HIGH (컴파일을 통과시키려고 타입 검사를 끄는 자리가 남지 않습니다)**

형태를 알 수 없는 값은 `unknown`으로 받아 좁힙니다.
컴파일 오류를 없애려고 `as`, `!`, `any`, `@ts-expect-error`로 검사를 우회하지 않습니다.

### 판단 기준

```mermaid
flowchart LR
	q1{"앱 밖에서<br>들어온 값인가?"} -- 아니요 --> q2{"외부 패키지나 표준 라이브러리의<br>타입이 실제 동작과 다른가?"} -- 예 --> r2("단언 위에<br>확인할 수 있는 이유")
	q1 -- 예 --> r1("스키마로 검증하고<br>결과에서 타입을 얻음")
	q2 -- 아니요 --> r3("분기로 좁히거나<br>계약을 고침")
```

저장소, 메시지, URL, 검증하지 않은 응답이 앱 밖의 값입니다.

### 표기별 보장 범위

| 표기 | 보장하는 것과 한계 |
| --- | --- |
| `as`, `!` | 실행 중 값을 검증하지 않습니다 |
| `any` | 이후 타입 검사를 약화합니다 |
| `@ts-expect-error` | 다음 줄 오류를 억제합니다. 해당 오류가 없어지면 오류를 보고합니다 |
| `as const` | 리터럴 추론과 읽기 전용 표기를 유지합니다. 금지 대상이 아닙니다 |
| `satisfies` | 식이 계약에 맞는지 검사합니다. 대상 타입으로 전체를 넓히지는 않습니다. 문맥 추론에는 영향을 줄 수 있습니다 |

### 유의 사항

- 예외 주석은 `docs-justify-convention-exceptions-with-a-reason-comment`를 따릅니다.
- "타입이 이상해서"는 확인할 수 있는 근거가 아닙니다.
- `any`와 `!`는 `tooling-configure-biome-to-enforce-these-rules`로 막습니다.
- `as`와 `@ts-expect-error`는 리뷰합니다.

참고: [TS 핸드북: unknown 타입](https://www.typescriptlang.org/docs/handbook/2/functions.html#unknown),
[Google TS: 타입과 non-null 단언](https://google.github.io/styleguide/tsguide.html#type-and-non-nullability-assertions).

**Incorrect 1 (앱 밖에서 온 값을 단언으로 통과시킵니다):**

<<< ../examples/types-narrow-unknown-instead-of-asserting/01-incorrect.ts

**Correct 1 (앱 밖에서 온 값은 좁히기 함수를 통과한 뒤에 씁니다):**

<<< ../examples/types-narrow-unknown-instead-of-asserting/02-correct.ts

**Incorrect 2 (`!`로 없을 수 있다는 사실을 지웁니다):**

<<< ../examples/types-narrow-unknown-instead-of-asserting/03-incorrect.ts

**Correct 2 (없을 수 있으면 그대로 드러냅니다):**

<<< ../examples/types-narrow-unknown-instead-of-asserting/04-correct.ts
