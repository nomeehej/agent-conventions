---
title: Validate Requests With Schemas
titleKo: 요청만 보고 아는 조건을 거르는 스키마
impact: HIGH
impactDescription: 핸들러와 service가 이미 검사된 값만 받아 같은 검사를 되풀이하지 않습니다
appliesWhen:
  - 요청의 본문, 주소, 쿼리, 헤더에서 값을 읽을 때
  - 입력의 길이, 범위, 형식, 필드 사이의 관계를 검사할 때
reviewWith: layer-keep-judgments-in-pure-functions, route-describe-every-field-with-an-example
tags: route, schema, hono
---

## Validate Requests With Schemas

**Impact: HIGH (핸들러와 service가 이미 검사된 값만 받아 같은 검사를 되풀이하지 않습니다)**

요청만 보고 알 수 있는 조건은 `<모듈>.schema.ts`의 요청 스키마가 거릅니다.
저장된 값을 봐야 아는 조건은 service와 function이 판단합니다.

### 판단 기준

| 조건 | 자리 | 응답 |
| --- | --- | --- |
| 형식, 길이, 범위, 정해진 값, 필드 사이의 관계 | 요청 스키마 | 400 |
| 대상이 있는지, 상태가 맞는지, 중복인지, 한도가 남았는지 | service, function | 404, 409 |
| 요청한 사람의 역할 | HTTP 계약의 `access` | 401, 403 |
| 요청한 쪽에 따라 지정해야 하거나 지정할 수 없는 값 | service가 맨 앞에서 부르는 function | 400, 403 |

### 스키마에 적는 것

| 대상 | 기준 |
| --- | --- |
| JSON 본문 | 계약에 `required: true`를 적습니다. 빼면 본문 없는 요청이 검사 없이 핸들러까지 갑니다 |
| 문자열 | 최소 길이와 최대 길이를 적습니다. 빈 문자열을 받아도 되면 그 뜻을 필드의 `description`에 적습니다 |
| 숫자 | 정수인지와 최소, 최대를 적습니다 |
| 배열 | 최대 개수를 적습니다 |
| 한도의 값 | 이름 붙인 상수를 씁니다. 둘 이상의 파일이 쓰면 모듈의 `_constant`에 둡니다 |
| 모르는 필드 | 버립니다. 스키마에 적은 필드만 핸들러에 닿습니다 |

### 필수 필드가 없는 스키마

`required: true`를 적으면 본문과 `content-type`이 모두 없는 요청은 빈 객체로 검사됩니다.
필드가 모두 선택인 스키마에서는 빈 객체가 맞는 값이므로, 이 요청이 핸들러까지 갑니다.
라이브러리의 문서에 적힌 400은 빈 객체가 스키마에 맞지 않는 경우에만 해당합니다.
본문이 필수인 계약에는 `createApiRoute`에서 `content-type`을 확인하는 middleware를 붙이고, 없는 요청을 415로 거절합니다.

| 다른 방법 | 쓰지 않는 이유 |
| --- | --- |
| 필드가 하나 이상인지 `refine`으로 확인함 | 빈 객체를 보내는 정상 요청까지 거절합니다 |
| 핸들러에서 확인함 | 새 주소에서 확인이 빠질 수 있습니다 |

### 유의 사항

- 스키마가 거른 조건을 service에서 다시 검사하지 않습니다(`typescript/absence-check-once-at-the-boundary`).
- 가입할 때는 요청만 보고 비밀번호를 바꿀 때는 저장된 값도 보는 조건처럼 두 곳이 함께 쓰는 조건은 function에 둡니다.
  스키마는 `refine`으로, service는 직접 그 function을 부릅니다.
- 스크립트처럼 HTTP를 거치지 않는 진입 파일은 같은 요청 스키마로 입력을 검사한 뒤 service를 부릅니다.
- 요청 스키마와 응답 스키마를 하나로 쓰지 않습니다. 한쪽에 필드를 더하면 다른 쪽이 함께 열립니다.

참고: [Zod OpenAPI Hono: 본문의 `required`와 `content-type`](https://jsr.io/@hono/zod-openapi/1.6.1/README.md).

**Incorrect 1 (요청만 보고 아는 수량의 범위를 service가 검사합니다):**

<<< ../examples/route-validate-requests-with-schemas/01-incorrect.ts

**Correct 1 (수량의 범위를 요청 스키마에 적습니다):**

<<< ../examples/route-validate-requests-with-schemas/02-correct.ts

**Incorrect 2 (`required`가 없어서 본문 없는 요청이 빈 객체로 핸들러에 닿습니다):**

<<< ../examples/route-validate-requests-with-schemas/03-incorrect.ts

**Correct 2 (`required: true`를 적어 본문 없는 요청을 거절합니다):**

<<< ../examples/route-validate-requests-with-schemas/04-correct.ts

**Incorrect 3 (필드가 모두 선택인 계약에 본문 없는 요청이 통과합니다):**

<<< ../examples/route-validate-requests-with-schemas/05-incorrect.ts

**Correct 3 (본문이 필수인 계약은 `content-type`이 없는 요청을 415로 거절합니다):**

<<< ../examples/route-validate-requests-with-schemas/06-correct-1.ts

<<< ../examples/route-validate-requests-with-schemas/06-correct-2.ts
