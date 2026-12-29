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
| 로그인하지 않음, 서명이 틀림 | 401 | `access` 검사, 서명을 확인하는 service |
| 역할이 모자람, 남의 대상 | 403. 있는지도 숨기기로 한 프로젝트면 404 | `access` 검사, service |
| 대상이 없음, 주소가 없음 | 404 | service, `notFound` |
| 지금 상태와 맞지 않음(이미 취소함, 중복, 재고 부족) | 409 | service |
| 본문의 `content-type`이 없거나 계약과 다름 | 415 | 프레임워크, `http`의 middleware |
| 너무 잦은 요청 | 429 | `http`의 middleware |
| 처리하지 못한 오류 | 500 | `onError` |
| 서버가 지금 일할 수 없음(`/health`) | 503 | service |

422는 쓰지 않습니다.
요청만 보고 알면 400, 저장된 상태 때문이면 409로 갈립니다.
이미 422를 약속한 API는 그 약속을 지킵니다.

### 오류가 나는 자리

| 자리 | 처리 |
| --- | --- |
| 요청 스키마 | router를 만드는 함수의 `defaultHook`. 어느 필드가 틀렸는지 화면에 필요하면 `fields` 하나만 더합니다 |
| 깨진 JSON, 틀린 `content-type` | `onError`에 닿은 500 미만의 `HTTPException`. `defaultHook`까지 오지 않습니다 |
| service의 거절 | 핸들러가 `status`마다 한 줄로 옮깁니다. `status`를 그대로 `code`로 씁니다 |
| 없는 주소 | `notFound`. 정하지 않으면 글자로만 답합니다 |
| 그 밖의 오류 | `onError`가 기록하고 500으로 답합니다. 오류의 메시지를 본문에 넣지 않습니다 |

### 빠뜨린 거절 찾기

성공을 돌려주는 줄 앞에 `result.status satisfies "<성공>"`을 적습니다.
service에 거절이 늘었는데 옮기지 않으면 그 줄에서 컴파일이 멈춥니다.
성공 응답이 `result`의 값을 function에 넘기면 넘기는 자리에서 멈추므로 적지 않아도 됩니다.

### 유의 사항

- 계약의 `responses`에는 그 주소만의 답을 적습니다.
  어느 주소나 같은 400, 401, 415, 429, 500과 `access`가 답하는 403은 적지 않습니다.
- `status`의 낱말은 API의 약속이 됩니다. 이름을 바꾸면 화면도 함께 바꿉니다.
- 오류의 모양은 `http`에 스키마 하나로 두고 계약의 모든 오류 응답이 씁니다.

참고: [Hono 문서: `onError`와 `notFound`](https://hono.dev/docs/api/hono),
[MDN: HTTP 상태 코드](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status).

**Incorrect 1 (검증 실패, 없는 주소, 처리하지 못한 오류가 저마다 다른 모양으로 나갑니다):**

<<< ../examples/route-answer-errors-in-one-shape/01-incorrect.ts

**Correct 1 (검증 실패는 router가, 나머지는 앱이 같은 모양으로 답합니다):**

<<< ../examples/route-answer-errors-in-one-shape/02-correct-1.ts

<<< ../examples/route-answer-errors-in-one-shape/02-correct-2.ts

**Incorrect 2 (옮기지 않은 거절 둘이 204로 나갑니다):**

<<< ../examples/route-answer-errors-in-one-shape/03-incorrect.ts

**Correct 2 (거절마다 한 줄을 두고 빠뜨리면 컴파일이 멈춥니다):**

<<< ../examples/route-answer-errors-in-one-shape/04-correct.ts
