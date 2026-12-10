---
title: Order Declarations Top Down
titleKo: 파일 안 선언은 위에서 아래로 읽히게 놓습니다
impact: HIGH
impactDescription: 파일을 열면 내보낸 계약과 대표 함수가 위쪽에 보이고 초기화 순서 오류가 생기지 않습니다
appliesWhen:
  - `.ts` 파일에 선언을 추가하거나 선언 자리를 옮길 때
  - 내보낸 계약 타입이나 한 파일만 쓰는 상수를 내보낸 함수보다 아래에 두려 할 때
  - 함수 본문 안에 지역 함수를 추가하거나 옮길 때
  - 제외: React 컴포넌트 본문 안 선언 자리를 바꾸는 경우
tags: functions, ordering
---

## Order Declarations Top Down

**Impact: HIGH (파일을 열면 내보낸 계약과 대표 함수가 위쪽에 보이고 초기화 순서 오류가 생기지 않습니다)**

내보낸 계약과 대표 함수를 위쪽에서 보여 주되 모듈 초기화에 필요한 선언 순서를 지킵니다.
선언은 파일 위에서 아래로 다음 순서로 놓습니다.

```mermaid
flowchart LR
	s1("import") --> s2("한 파일만<br>쓰는 상수") --> s3("내보낸<br>계약 타입")
	s3 --> s4("내보낸<br>대표 함수") --> s5("모듈을 불러올 때<br>계산하는 선언")
```

모듈 초기화가 끝난 뒤 부르는 함수는 본문이 참조하는 대상이 아래에 있어도 됩니다.
함수 본문 참조는 호출 시점에 읽기 때문입니다.
즉시 계산하는 선언은 자기가 부르는 선언 뒤에 둡니다.
본문 안 지역 함수는 처음 부르는 줄보다 위에 둡니다.
함수 본문은 위에서 아래로 실행되기 때문입니다.

참고: [TS 코딩 가이드라인: 타입 정의가 먼저](https://github.com/microsoft/TypeScript/wiki/Coding-guidelines),
[MDN: let, const의 일시적 사각지대](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/let).

**Incorrect 1 (내보낸 계약 타입이 함수 아래에 있어 시그니처를 읽으려면 파일을 끝까지 내려가야 합니다):**

<<< ../examples/functions-order-declarations-top-down/01-incorrect.ts

**Correct 1 (내보낸 계약 타입을 먼저 두고 그 계약을 받는 함수를 바로 아래에 둡니다):**

<<< ../examples/functions-order-declarations-top-down/02-correct.ts

**Incorrect 2 (모듈을 불러올 때 계산되는 선언이 자기가 부르는 선언보다 위에 있습니다):**

<<< ../examples/functions-order-declarations-top-down/03-incorrect.ts

**Correct 2 (모듈을 불러올 때 계산되는 선언은 자기가 부르는 선언 뒤에 둡니다):**

<<< ../examples/functions-order-declarations-top-down/04-correct.ts
