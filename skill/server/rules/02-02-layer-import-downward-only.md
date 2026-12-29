---
title: Import Downward Only
titleKo: 위층에서 아래층으로만 흐르는 가져오기
impact: CRITICAL
impactDescription: 층의 뜻이 문장이 아니라 가져오기 한 줄로 검사됩니다
appliesWhen:
  - 서버 파일에 가져오기를 더하거나 바꿀 때
  - 서버의 두 층이 같은 타입을 함께 쓰게 될 때
reviewWith: layer-divide-by-what-code-depends-on, tooling-block-layer-violations-with-lint
tags: layer, imports
---

## Import Downward Only

**Impact: CRITICAL (층의 뜻이 문장이 아니라 가져오기 한 줄로 검사됩니다)**

가져오기는 route, service, query, function, 바탕의 차례로 아래로만 갑니다.
바탕은 스키마, 상수, 타입입니다.
요청 스키마만 function을 부를 수 있습니다. 요청만 보고 아는 조건이 거기에도 필요하기 때문입니다.
위로 가는 가져오기가 하나 생기면 아래층을 따로 시험하거나 다시 쓸 수 없습니다.
`import type`도 똑같이 셉니다.

### 가져오기 표

| 가져오는 쪽 | 가져와도 되는 것 | 가져오지 않는 것 |
| --- | --- | --- |
| `*.route.ts`, `http` | service, function, 바탕, `http` | query, 표, ORM, 다른 route 파일, `config` |
| `_service` | 다른 service, query, function, 바탕 | HTTP 프레임워크, `http`, route, 표, ORM, `config` |
| `_query` | 다른 query, `database/_sql`, function, 바탕, 표, ORM | HTTP 프레임워크, `http`, route, service, `config` |
| `database/_sql` | 다른 조각, function, 바탕, 표, ORM | `_query`와 그 위의 모든 층, `config` |
| `_function` | 다른 function, `util`, 바탕 | 위의 모든 층, 표, ORM, 파일과 네트워크, `config` |
| `util` | 다른 `util`, 바탕 | 모든 모듈, 표, ORM, 파일과 네트워크, `config` |
| `*.schema.ts` | function, 바탕, 스키마 라이브러리 | 위의 모든 층, 표, ORM, `config` |
| `_constant`, `_type` | 바탕. 행의 타입을 끌어낼 때만 표 정의의 타입 | 그 밖의 모든 층, ORM, `config` |
| 표 정의 | 다른 표 정의, 바탕, ORM | 그 밖의 모든 층, `config` |
| `main.ts`, `app.ts`, `script`, 테스트 | 모든 층 | 없습니다 |

### 짚어 둘 칸

| 경우 | 기준 |
| --- | --- |
| route가 query를 바로 부름 | 하지 않습니다. route는 늘 service를 거칩니다 |
| service가 function을, query가 바탕을 가져옴 | 됩니다. route와 query 사이만 아니면 층을 건너뛰어도 됩니다 |
| `database/database.ts`의 `Database`, `Transaction` 타입 | 바탕입니다. 어느 층이든 가져옵니다 |
| `database/create-database.ts` | 진입 파일과 테스트만 가져옵니다 |
| `@hono/zod-openapi`의 `z` | `*.schema.ts`만 가져옵니다. service가 바깥의 답을 검사할 때는 스키마 라이브러리를 바로 가져옵니다 |
| 요청 스키마와 service가 같은 조건을 봄 | 조건을 function에 두고 둘이 부릅니다. 그 function은 스키마 파일을 가져오지 않습니다 |
| `util` | function과 같은 층입니다. function을 가져오는 층은 `util`도 가져옵니다 |
| 다른 모듈의 파일 | 같은 표를 따릅니다. route 파일을 가져오는 곳은 `app.ts` 하나입니다 |

### 두 층이 함께 쓰는 타입

query가 돌려주고 function이 받는 모양은 `_type`에 둡니다.
표의 행과 같으면 표 정의에서 끌어냅니다(`typescript/types-derive-subsets-with-indexed-access`).
query 파일에서 타입을 내보내면 function이 query를 가져오게 됩니다.

### 유의 사항

- 파일끼리 서로 가져오는 고리는 같은 층에서도 만들지 않습니다. 둘이 함께 쓰는 것을 셋째 파일로 뺍니다.
- 가져오지 않으려고 같은 함수를 복사하지 않습니다. 그 함수의 층이 틀렸는지 먼저 봅니다.

참고: [Biome 문서: noRestrictedImports](https://biomejs.dev/linter/rules/no-restricted-imports/).

**Incorrect 1 (function이 타입 하나 때문에 query를 가져옵니다):**

<<< ../examples/layer-import-downward-only/01-incorrect-1.ts

<<< ../examples/layer-import-downward-only/01-incorrect-2.ts

**Correct 1 (두 층이 쓰는 모양을 `_type`에 두고 표 정의에서 끌어냅니다):**

<<< ../examples/layer-import-downward-only/02-correct-1.ts

<<< ../examples/layer-import-downward-only/02-correct-2.ts

**Incorrect 2 (service가 HTTP의 context를 받아 응답을 만듭니다):**

<<< ../examples/layer-import-downward-only/03-incorrect.ts

**Correct 2 (service는 값을 받고 결과의 이름을 돌려줍니다):**

<<< ../examples/layer-import-downward-only/04-correct.ts
