---
title: Describe Every Field With an Example
titleKo: 필드마다 적는 설명과 예시
impact: MEDIUM
impactDescription: 문서만 읽고 실제로 통과하는 요청을 만듭니다
appliesWhen:
  - 요청이나 응답의 스키마에 필드를 더하거나 필드의 뜻, 조건, 단위를 바꿀 때
  - 스키마의 `description`이나 `example`을 적거나 고칠 때
reviewWith: >-
  route-describe-each-operation-briefly, route-validate-requests-with-schemas,
  comment/place-put-a-box-on-every-declaration
tags: route, schema, openapi, docs
---

## Describe Every Field With an Example

**Impact: MEDIUM (문서만 읽고 실제로 통과하는 요청을 만듭니다)**

요청과 응답의 필드마다 `description`과 `example`을 적습니다.
요청 본문의 스키마에는 본문 전체의 `example`을 하나 더 적습니다.
주소와 쿼리의 값도 필드로 봅니다.

### 구성

| 적는 곳 | 기준 |
| --- | --- |
| 필드의 `description` | 명사구로 시작합니다. 조건은 그 뒤에 `~인 경우, ~합니다` 문장으로 적습니다 |
| 단위와 기본값 | 설명의 끝에 `[unit: sec]`, `[default: 20]`으로 적습니다 |
| 열거 값 | 값마다 한 줄로 뜻을 적습니다 |
| 필드의 `example` | 형식에 맞는 값 하나 |
| 객체나 객체의 배열인 필드 | `description`만 적습니다. 예시는 안쪽의 필드에 적습니다 |
| 요청 본문의 `example` | 실제로 통과하는 본문 하나. 함께 지정할 수 없는 필드를 섞지 않습니다 |

요청 본문의 `example`이 없으면 문서 도구가 필드의 예시를 모아 본문을 만듭니다.
함께 지정할 수 없는 두 필드가 모두 든 본문이 예시로 나오고, 그대로 보내면 400입니다.

### 유의 사항

- 예시는 지어낸 값입니다. 실제 사용자의 이름, 주소, ID를 쓰지 않습니다.
- 뜻이 같은 필드는 문서 전체에서 같은 예시를 씁니다. 사용자의 이름이 어디서나 `Mina`인 것이 그 예입니다.
- 필드의 설명은 `description`에만 적습니다. 스키마의 상자에 같은 필드의 줄을 두지 않습니다.
  상자에는 문서에 나가지 않는 쓰임, 주의, 근거를 적습니다.
- 설명이나 예시가 없는 필드는 만들어진 OpenAPI 문서를 읽는 검사로 찾습니다.

참고: [OpenAPI 3.1: Media Type Object의
`example`](https://spec.openapis.org/oas/v3.1.0.html#media-type-object),
[Redocly CLI: 설명과 예시를 확인하는 규칙](https://redocly.com/docs/cli/rules/built-in-rules).

**Incorrect 1 (필드의 설명이 코드의 상자에만 있어서 문서에는 이름과 타입만 나옵니다):**

<<< ../examples/route-describe-every-field-with-an-example/01-incorrect.ts

**Correct 1 (설명과 예시를 필드에 적고 상자에는 쓰임만 남깁니다):**

<<< ../examples/route-describe-every-field-with-an-example/02-correct.ts

**Incorrect 2 (본문의 예시가 없어서 쿠폰과 포인트를 함께 보내는 본문이 문서에 나옵니다):**

<<< ../examples/route-describe-every-field-with-an-example/03-incorrect.ts

**Correct 2 (실제로 통과하는 본문 하나를 예시로 적습니다):**

<<< ../examples/route-describe-every-field-with-an-example/04-correct.ts
