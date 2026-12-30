---
title: Answer Errors in One Shape
titleKo: 모든 오류에 하나로 맞춘 응답의 모양
impact: HIGH
impactDescription: 화면이 오류를 `code` 하나로 가르고 빠뜨린 거절이 성공으로 나가지 않습니다
appliesWhen:
  - 서버의 오류 응답을 만들거나 상태 코드를 정할 때
  - service의 거절을 HTTP로 옮길 때
  - 앱의 `onError`, `notFound`, 검증 실패의 처리를 바꿀 때
reviewWith: service-return-refusals-and-throw-failures, entry-log-failures-once-at-the-edge
tags: route, error, hono
---

## Answer Errors in One Shape

**Impact: HIGH (화면이 오류를 `code` 하나로 가르고 빠뜨린 거절이 성공으로 나가지 않습니다)**

오류 응답은 어디서 나든 `code`가 있는 한 모양입니다.
화면은 상태 코드나 문장이 아니라 `code`로 갈립니다.

### 상태 코드

| 상황 | 상태 코드 | 알아내는 곳 |
| --- | --- | --- |
| 요청이 스키마에 맞지 않음, JSON이 깨짐 | 400 | 요청 스키마 |
| 요청한 쪽이 지정해야 하는 값이 없음 | 400 | service가 부르는 function |
| 로그인하지 않음, 서명이 틀림 | 401 | `access` 검사, 서명을 확인하는 service |
| 역할이 모자람, 남의 대상, 요청한 쪽이 지정할 수 없는 값 | 403. 있는지도 숨기기로 한 프로젝트면 404 | `access` 검사, service |
| 대상이 없음, 주소가 없음 | 404 | service, `notFound` |
| 지금 상태와 맞지 않음(이미 취소함, 중복, 재고 부족) | 409 | service |
| 본문의 `content-type`이 없거나 계약과 다름 | 415 | 프레임워크, `http`의 middleware |
| 너무 잦은 요청 | 429 | `http`의 middleware |
| 처리하지 못한 오류 | 500 | `onError` |
| 서버가 지금 일할 수 없음(`/health`) | 503 | service |

422는 쓰지 않습니다.
요청만 보고 알면 400, 저장된 상태 때문이면 409로 갈립니다.
이미 422나 다른 상태를 약속한 API는 그 약속을 지킵니다.

### 오류가 나는 자리

| 자리 | 처리 |
| --- | --- |
| 요청 스키마 | router를 만드는 함수의 `defaultHook`. 어느 필드가 틀렸는지 화면에 필요하면 `fields` 하나만 더합니다 |
| 깨진 JSON, 틀린 `content-type` | `onError`에 닿은 500 미만의 `HTTPException`. `defaultHook`까지 오지 않습니다 |
| service의 거절 | 핸들러가 `answerRefusal` 한 줄로 옮깁니다. `status`가 그대로 `code`입니다 |
| 없는 주소 | `notFound`. 정하지 않으면 글자로만 답합니다 |
| 그 밖의 오류 | `onError`가 기록하고 500으로 답합니다. 오류의 메시지를 본문에 넣지 않습니다 |

### 거절을 옮기는 한 줄

핸들러는 성공이 아닌 결과를 `if (result.status !== "<성공>") return answerRefusal(context, result)` 한 줄로 옮깁니다.
성공이 둘이면 두 이름을 모두 비교합니다.
코드마다의 HTTP 상태는 핸들러가 아니라 오류 코드의 목록에 적습니다.

| 파일 | 맡는 일 |
| --- | --- |
| `http/_constant/api-error.ts` | 서버의 모든 오류 코드와 HTTP 상태, 문서에 표시할 조건 |
| `http/answer-refusal.ts` | 거절의 `status`로 HTTP 상태를 찾아 오류 본문으로 답합니다 |
| `http/build-error-content.ts` | 코드의 목록으로 계약의 오류 본문과 예시를 만듭니다 |

한 코드는 늘 같은 HTTP 상태로 답합니다.
같은 까닭을 두 상태로 답해야 하면 코드를 둘로 나눕니다.
이미 답하고 있는 상태가 모듈마다 다르면 HTTP 상태의 목록을 모듈의 `_constant`에 두고 `answerRefusal`의 인자로 넘깁니다.

### 컴파일이 멈추는 경우

service에 거절을 더하고 옮기지 않은 자리는 아래처럼 드러납니다.

| 빠뜨린 것 | 결과 |
| --- | --- |
| 오류 코드의 목록에 없는 `status` | `answerRefusal`에서 멈춥니다 |
| 모든 응답에 본문이 있는 계약에 적지 않은 HTTP 상태 | 핸들러에서 멈춥니다 |
| 본문 없는 응답(204)이 있는 계약에 적지 않은 HTTP 상태 | 멈추지 않습니다 |
| 같은 HTTP 상태의 `buildErrorContent`에 적지 않은 코드 | 멈추지 않습니다 |

타입 검사가 찾지 못하는 둘은 직접 확인합니다.
service에 거절을 더하면 그 service를 부르는 계약마다 `buildErrorContent`의 코드를 함께 고칩니다.

### 유의 사항

- 계약의 `responses`에는 그 주소만의 답을 적습니다.
  어느 주소나 같은 400, 401, 415, 429, 500과 `access`가 답하는 403은 적지 않습니다.
  문서에 필요하면 middleware를 붙이는 `createApiRoute`가 계약에 한 번에 더합니다.
- `status`의 낱말은 API의 약속이 됩니다. 이름을 바꾸면 화면도 함께 바꿉니다.
- 오류의 모양은 `http`에 스키마 하나로 두고 계약의 모든 오류 응답이 씁니다.

참고: [Hono 문서: `onError`와 `notFound`](https://hono.dev/docs/api/hono),
[MDN: HTTP 상태 코드](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status).

**Incorrect 1 (검증 실패, 없는 주소, 처리하지 못한 오류가 저마다 다른 모양으로 나갑니다):**

<<< ../examples/route-answer-errors-in-one-shape/01-incorrect.ts

**Correct 1 (검증 실패는 router가, 나머지는 앱이 같은 모양으로 답합니다):**

<<< ../examples/route-answer-errors-in-one-shape/02-correct-1.ts

<<< ../examples/route-answer-errors-in-one-shape/02-correct-2.ts

**Incorrect 2 (거절마다 `if`를 적다가 빠뜨린 거절 셋이 204로 나갑니다):**

<<< ../examples/route-answer-errors-in-one-shape/03-incorrect.ts

**Correct 2 (성공이 아니면 모두 거절로 답하고 HTTP 상태는 코드의 목록에서 찾습니다):**

<<< ../examples/route-answer-errors-in-one-shape/04-correct-1.ts

<<< ../examples/route-answer-errors-in-one-shape/04-correct-2.ts

<<< ../examples/route-answer-errors-in-one-shape/04-correct-3.ts

<<< ../examples/route-answer-errors-in-one-shape/04-correct-4.ts
