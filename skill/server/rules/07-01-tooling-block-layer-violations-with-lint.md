---
title: Block Layer Violations With Lint
titleKo: 층을 어긴 코드를 막는 Biome 설정
impact: HIGH
impactDescription: 층의 규칙을 사람이 기억하지 않아도 어긴 줄에서 검사가 멈춥니다
appliesWhen:
  - 서버 프로젝트에 `biome` 설정을 처음 넣거나 층의 규칙을 바꿀 때
  - 서버의 역할 폴더나 루트 폴더의 규칙을 바꿀 때
requiresSelected: layer-import-downward-only
reviewWith: tooling-shrink-the-exception-list
tags: tooling, lint, layer
---

## Block Layer Violations With Lint

**Impact: HIGH (층의 규칙을 사람이 기억하지 않아도 어긴 줄에서 검사가 멈춥니다)**

층의 가져오기 표는 `noRestrictedImports`로, 코드의 모양은 GritQL 플러그인으로 막습니다.
설정은 TypeScript 규칙의 Biome 설정에 더합니다(`typescript/tooling-configure-biome-to-enforce-these-rules`).

### 구성

| 막는 것 | 방법 | 담당 규칙 |
| --- | --- | --- |
| 위층, HTTP, ORM, 표, 연결, 환경 값 가져오기 | 역할 폴더마다 `overrides`의 `noRestrictedImports` | `layer-import-downward-only` |
| 파일끼리 서로 가져오는 고리 | `noImportCycles` | `layer-import-downward-only` |
| `createApiRoute`를 거치지 않는 계약 | route 파일의 `paths`에서 `createRoute`, `OpenAPIHono`, `Hono` 금지 | `route-declare-access-on-every-operation` |
| 계약 없이 `router.get(…)`으로 만드는 주소 | `no-route-without-contract.grit` | `route-declare-access-on-every-operation` |
| `_query`의 `.transaction(`과 `return {status}` | `no-judgment-in-query.grit` | `database-keep-queries-free-of-judgment` |
| 트랜잭션 콜백 안의 바깥 `database` | `no-outer-database-in-transaction.grit` | `service-open-transactions-only-in-services` |
| 안에서 읽는 시각 | `no-clock.grit` | `service-take-the-database-first-and-now-in-params` |
| `_sql`의 `await` | `no-await-in-sql.grit` | `database-collect-sql-fragments-in-one-folder` |
| `sql.raw` | `no-raw-sql.grit` | `database-keep-queries-free-of-judgment` |

### 설정할 때 알아 둘 것

- `overrides`의 `noRestrictedImports`는 위의 설정을 통째로 바꿉니다. 상대경로 금지를 묶음마다 다시 적습니다.
- `import type`도 막힙니다. 타입만 봐주는 선택이 없어서 함께 쓰는 모양을 `_type`에 둡니다.
- `@/module/*/_query/**`처럼 가운데에 `*`가 있는 경로도 잡힙니다.
- 플러그인의 `includes`는 `**/`로 시작합니다.
  Biome 2.5에서는 `src/`로 시작하면 어느 파일에도 걸리지 않는데 오류도 나지 않습니다.
  켠 뒤에는 어긴 줄을 하나 적어 멈추는지 봅니다.
- 저장소 하나에 앱이 여럿이면 `overrides`의 경로를 저장소 맨 위에서부터 적습니다.
  `app/server/src/module/*/_service/**`가 그 예입니다.
- 테스트 파일은 `!**/*.test.ts`로 뺍니다. 테스트는 어느 층이든 가져옵니다.
- 역할 폴더나 루트 폴더의 규칙을 바꾸면 같은 변경에서 `overrides`에 줄을 더합니다. 더하지 않은 폴더는 검사 밖입니다.

### 리뷰로 남는 것

| 대상 | 도구가 보지 못하는 까닭 |
| --- | --- |
| service에 남은 판단 | 비교 하나는 허용이라 뜻을 봐야 압니다 |
| 거절보다 앞에 있는 쓰기, 잠그는 순서 | 함수가 무엇을 하는지는 이름에만 있습니다 |
| 주인 아닌 모듈의 표 쓰기 | 표와 주인의 짝이 설정에 없습니다 |
| 삼항으로 돌려주는 `{status}` | 플러그인이 `return`과 화살표 본문만 봅니다 |
| function의 `fetch`, `Math.random()`, `process.env`, `console` | 가져오지 않고 쓰는 전역이라 가져오기 검사에 걸리지 않습니다 |
| 바깥 호출이 트랜잭션 안에 있는지 | 어느 객체가 바깥인지 모릅니다 |
| 후속 처리가 service 밖에 있는지 | 뜻을 봐야 압니다 |

참고: [Biome 문서: noRestrictedImports](https://biomejs.dev/linter/rules/no-restricted-imports/),
[Biome 문서: 린터 플러그인](https://biomejs.dev/linter/plugins/).

**Correct (고리를 막고, 역할 폴더마다 가져오지 않는 것을 적습니다):**

<<< ../examples/tooling-block-layer-violations-with-lint/01-correct.json

**Correct (코드의 모양은 역할 폴더에만 켠 플러그인으로 잡습니다):**

<<< ../examples/tooling-block-layer-violations-with-lint/02-correct-1.json

<<< ../examples/tooling-block-layer-violations-with-lint/02-correct-2.grit

<<< ../examples/tooling-block-layer-violations-with-lint/02-correct-3.grit

<<< ../examples/tooling-block-layer-violations-with-lint/02-correct-4.grit

<<< ../examples/tooling-block-layer-violations-with-lint/02-correct-5.grit

<<< ../examples/tooling-block-layer-violations-with-lint/02-correct-6.grit

<<< ../examples/tooling-block-layer-violations-with-lint/02-correct-7.grit
