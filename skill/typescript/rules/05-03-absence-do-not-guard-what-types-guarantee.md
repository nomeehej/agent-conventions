---
title: Do Not Guard What the Types Already Guarantee
titleKo: 타입이 보장하는 조건의 재검사 금지
impact: HIGH
impactDescription: 불필요한 검사를 줄이고 값이 실제로 없을 수 있는 경우만 확인합니다
appliesWhen:
  - `isNil`, `typeof`, 옵셔널 체이닝으로 값을 검사하는 분기를 추가, 변경할 때
  - 선택 필드에 값을 넣으면서 `undefined`를 피하려고 조건부 스프레드를 쓸 때
  - 제외: `unknown`이나 앱 밖에서 온 값을 좁히는 경우
reviewWith: >-
  types-narrow-unknown-instead-of-asserting, absence-expose-optional-values-instead-of-silent-fallbacks,
  absence-check-once-at-the-boundary
tags: absence
---

## Do Not Guard What the Types Already Guarantee

**Impact: HIGH (불필요한 검사를 줄이고 값이 실제로 없을 수 있는 경우만 확인합니다)**

타입이 이미 보장하는 조건은 다시 검사하지 않습니다.

### 판단 기준

| 검사 대상 | 처리 |
| --- | --- |
| `string`의 `?.trim()`, `number`의 `typeof`, 필수 필드의 `isNil` | 제거합니다. 타입이 보장하기 때문입니다 |
| `string \| null`의 `isNil` | 유지합니다. 값이 없을 수 있기 때문입니다 |
| 생성된 응답 타입이 선언한 필드 | 타입이 보장하는 값으로 봅니다 |
| `unknown`, 타입이 없는 외부 입력(직접 파싱한 JSON, 저장소, URL, 메시지) | `types-narrow-unknown-instead-of-asserting`에 따라 검증합니다 |
| 유한 수 여부 | JSON 문법에는 `NaN`, `Infinity`가 없어 서버 JSON 숫자는 검사하지 않습니다. 계산이나 파싱(`Number`, `parseFloat`)으로 만든 `number`는 그 경계에서 `Number.isFinite`로 검사합니다 |
| 배열 인덱스, 열린 키 조회 | 필요한 검사를 남깁니다. 컴파일러 옵션과 실제 길이에 따라 값이 없을 수 있기 때문입니다 |

### 선택 필드의 생략

선택 필드의 생략과 `undefined` 대입은 소비 계약에 맞춥니다.

| 소비 계약 | 객체 구성 |
| --- | --- |
| 두 상태를 구분하지 않고 타입도 허용 | `undefined`를 바로 넣어 불필요한 조건부 스프레드를 줄입니다 |
| `in`, `Object.hasOwn`, 객체 병합, 패치 등에서 구분 | 조건부 스프레드를 유지하고 생략이 필요한 계약을 선언의 상자에 `@constraint`로 적습니다 |
| 소비처를 알 수 없는 공개 계약 | 조건부 스프레드를 유지합니다 |
| `exactOptionalPropertyTypes` 사용 | `value?: T`에 `undefined`를 쓸 수 있는지 확인합니다 |
| `value?: T \| undefined`처럼 명시적으로 허용 | 조건부 스프레드로 바꾸지 않습니다 |

참고: [typescript-eslint 문서: no-unnecessary-condition](https://typescript-eslint.io/rules/no-unnecessary-condition/),
[TypeScript 문서: exactOptionalPropertyTypes](https://www.typescriptlang.org/tsconfig/#exactOptionalPropertyTypes),
[TypeScript 문서: noUncheckedIndexedAccess](https://www.typescriptlang.org/tsconfig/#noUncheckedIndexedAccess).

**Incorrect 1 (타입이 `string`으로 보장한 값을 다시 검사합니다):**

<<< ../examples/absence-do-not-guard-what-types-guarantee/01-incorrect.ts

**Correct 1 (타입이 보장하는 조건은 다시 검사하지 않습니다):**

<<< ../examples/absence-do-not-guard-what-types-guarantee/02-correct.ts

**Incorrect 2 (생략과 `undefined`를 구분하지 않는 내부 계약에서 키를 조건부로 생략합니다):**

<<< ../examples/absence-do-not-guard-what-types-guarantee/03-incorrect.ts

**Correct 2 (생략과 같은 뜻이고 타입도 허용하면 `undefined`를 그대로 넣습니다):**

<<< ../examples/absence-do-not-guard-what-types-guarantee/04-correct.ts
