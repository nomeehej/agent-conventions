---
layer: full
readWhen: `biome`의 층 규칙이나 역할 폴더, 루트 폴더를 바꿀 때
---

# 층을 어긴 코드를 막는 Biome 설정

층의 규칙은 typescript 7.1의 설정에 Biome의 가져오기 금지와 `grit` 플러그인을 더해 막습니다.

## 구성

| 막는 것 | 방법 | 담당 규칙 |
| --- | --- | --- |
| 위층, HTTP, ORM, 표, 연결, 환경 값 가져오기 | 역할 폴더마다 `overrides`의 `noRestrictedImports` | 2.2 |
| 파일끼리 서로 가져오는 고리 | `noImportCycles` | 2.2 |
| `createApiRoute`를 거치지 않는 계약 | route 파일의 `paths`에서 `createRoute`, `OpenAPIHono`, `Hono` 금지 | 3.5 |
| 계약 없이 `router.get(…)`으로 만드는 주소 | `no-route-without-contract.grit` | 3.5 |
| `_query`의 `.transaction(`과 `return {status}` | `no-judgment-in-query.grit` | 5.1 |
| 트랜잭션 콜백 안의 바깥 `database` | `no-outer-database-in-transaction.grit` | 4.3 |
| 안에서 읽는 시각 | `no-clock.grit` | 4.5 |
| `_sql`의 `await` | `no-await-in-sql.grit` | 5.2 |
| `sql.raw` | `no-raw-sql.grit` | 5.1 |

## 설정할 때 알아 둘 것

- `overrides`의 `noRestrictedImports`는 위의 설정을 통째로 바꿉니다. 상대경로 금지를 묶음마다 다시 적습니다.
- `import type`도 막힙니다. 타입만 봐주는 선택이 없어서 함께 쓰는 모양을 `_type`에 둡니다.
- `@/module/*/_query/**`처럼 가운데에 `*`가 있는 경로도 잡힙니다.
- 플러그인의 `includes`는 `**/`로 시작합니다.
  Biome `2.5`에서는 `src/`로 시작하면 어느 파일에도 걸리지 않는데 오류도 나지 않습니다.
  켠 뒤에는 어긴 줄을 하나 적어 멈추는지 봅니다.
- 저장소 하나에 앱이 여럿이면 `overrides`의 경로를 저장소 맨 위에서부터 적습니다.
  `app/server/src/module/*/_service/**`가 그 예입니다.
- 테스트 파일은 `!**/*.test.ts`로 뺍니다. 테스트는 어느 층이든 가져옵니다.
- 역할 폴더나 루트 폴더의 규칙을 바꾸면 같은 변경에서 `overrides`에 줄을 더합니다. 더하지 않은 폴더는 검사 밖입니다.

## 리뷰로 남는 것

| 대상 | 도구가 보지 못하는 까닭 |
| --- | --- |
| service에 남은 판단 | 비교 하나는 허용이라 뜻을 봐야 압니다 |
| 거절보다 앞에 있는 쓰기, 잠그는 순서 | 함수가 무엇을 하는지는 이름에만 있습니다 |
| 주인 아닌 모듈의 표 쓰기 | 표와 주인의 짝이 설정에 없습니다 |
| 삼항으로 돌려주는 `{status}` | 플러그인이 `return`과 화살표 본문만 봅니다 |
| function의 `fetch`, `Math.random()`, `process.env`, `console` | 가져오지 않고 쓰는 전역이라 가져오기 검사에 걸리지 않습니다 |
| 바깥 호출이 트랜잭션 안에 있는지 | 어느 객체가 바깥인지 모릅니다 |
| 트랜잭션 안의 바깥 `database`를 둘째 인자, 객체, 다른 이름에 담아 쓴 곳 | 플러그인이 속성, 메서드, 첫 인자만 봅니다 |
| 콜백 안에서 `database`라는 지역 변수를 다시 선언한 곳(허용인데 보고함) | 플러그인이 매개변수의 이름만 구분합니다 |
| 후속 처리가 service 밖에 있는지 | 뜻을 봐야 압니다 |

참고: [Biome 문서: noRestrictedImports](https://biomejs.dev/linter/rules/no-restricted-imports/),
[Biome 문서: 린터 플러그인](https://biomejs.dev/linter/plugins/).

**Correct (고리를 막고, 역할 폴더마다 가져오지 않는 것을 적습니다):**

```json
{
	"linter": {"rules": {"suspicious": {"noImportCycles": "error"}}},
	"overrides": [
		{
			"includes": ["src/module/*/*.route.ts", "!**/*.test.ts"],
			"linter": {"rules": {"style": {"noRestrictedImports": {"level": "error", "options": {
				"paths": {
					"@hono/zod-openapi": {"importNames": ["createRoute", "OpenAPIHono", "z"], "message": "createApiRoute와 createApiRouter를 쓰고 스키마는 스키마 파일에 둡니다."},
					"hono": {"importNames": ["Hono"], "message": "createApiRouter를 씁니다."}
				},
				"patterns": [
					{"group": ["../**", "./**"], "message": "절대경로로 가져옵니다."},
					{"group": ["@/module/*/*.route"], "message": "route 파일을 가져오는 곳은 app.ts 하나입니다."},
					{"group": ["@/module/*/_query/**"], "message": "query는 service와 query만 부릅니다."},
					{"group": ["drizzle-orm", "drizzle-orm/**", "@/database/**", "!@/database/database"], "message": "SQL과 표는 query만 씁니다."},
					{"group": ["@/config/**"], "message": "환경 값은 진입 파일이 읽어 넘깁니다."}
				]
			}}}}}
		},
		{
			"includes": ["src/http/**", "!**/*.test.ts"],
			"linter": {"rules": {"style": {"noRestrictedImports": {"level": "error", "options": {
				"patterns": [
					{"group": ["../**", "./**"], "message": "절대경로로 가져옵니다."},
					{"group": ["@/module/*/*.route"], "message": "route 파일을 가져오는 곳은 app.ts 하나입니다."},
					{"group": ["@/module/*/_query/**"], "message": "query는 service와 query만 부릅니다."},
					{"group": ["drizzle-orm", "drizzle-orm/**", "@/database/**", "!@/database/database"], "message": "SQL과 표는 query만 씁니다."},
					{"group": ["@/config/**"], "message": "환경 값은 진입 파일이 읽어 넘깁니다."}
				]
			}}}}}
		},
		{
			"includes": ["src/module/*/_service/**", "!**/*.test.ts"],
			"linter": {"rules": {"style": {"noRestrictedImports": {"level": "error", "options": {
				"patterns": [
					{"group": ["../**", "./**"], "message": "절대경로로 가져옵니다."},
					{"group": ["hono", "hono/**", "@hono/**", "@/http/**"], "message": "HTTP는 route 층만 압니다."},
					{"group": ["@/module/*/*.route"], "message": "route 파일을 가져오는 곳은 app.ts 하나입니다."},
					{"group": ["drizzle-orm", "drizzle-orm/**", "@/database/**", "!@/database/database"], "message": "SQL과 표는 query만 씁니다."},
					{"group": ["@/config/**"], "message": "환경 값은 진입 파일이 읽어 넘깁니다."}
				]
			}}}}}
		},
		{
			"includes": ["src/module/*/_query/**", "!**/*.test.ts"],
			"linter": {"rules": {"style": {"noRestrictedImports": {"level": "error", "options": {
				"patterns": [
					{"group": ["../**", "./**"], "message": "절대경로로 가져옵니다."},
					{"group": ["hono", "hono/**", "@hono/**", "@/http/**"], "message": "HTTP는 route 층만 압니다."},
					{"group": ["@/module/*/*.route", "@/module/*/_service/**"], "message": "아래층은 위층을 가져오지 않습니다."},
					{"group": ["@/database/create-database"], "message": "연결은 진입 파일만 만듭니다."},
					{"group": ["@/config/**"], "message": "환경 값은 진입 파일이 읽어 넘깁니다."}
				]
			}}}}}
		},
		{
			"includes": ["src/database/_sql/**", "!**/*.test.ts"],
			"linter": {"rules": {"style": {"noRestrictedImports": {"level": "error", "options": {
				"patterns": [
					{"group": ["../**", "./**"], "message": "절대경로로 가져옵니다."},
					{"group": ["hono", "hono/**", "@hono/**", "@/http/**"], "message": "HTTP는 route 층만 압니다."},
					{"group": ["@/module/*/*.route", "@/module/*/_service/**", "@/module/*/_query/**"], "message": "아래층은 위층을 가져오지 않습니다."},
					{"group": ["@/database/create-database"], "message": "연결은 진입 파일만 만듭니다."},
					{"group": ["@/config/**"], "message": "환경 값은 진입 파일이 읽어 넘깁니다."}
				]
			}}}}}
		},
		{
			"includes": ["src/module/*/_function/**", "!**/*.test.ts"],
			"linter": {"rules": {"style": {"noRestrictedImports": {"level": "error", "options": {
				"patterns": [
					{"group": ["../**", "./**"], "message": "절대경로로 가져옵니다."},
					{"group": ["hono", "hono/**", "@hono/**", "@/http/**"], "message": "HTTP는 route 층만 압니다."},
					{"group": ["@/module/*/*.route", "@/module/*/_service/**", "@/module/*/_query/**"], "message": "아래층은 위층을 가져오지 않습니다."},
					{"group": ["drizzle-orm", "drizzle-orm/**", "@/database/**", "!@/database/database"], "message": "SQL과 표는 query만 씁니다."},
					{"group": ["@/config/**"], "message": "환경 값은 진입 파일이 읽어 넘깁니다."},
					{"group": ["node:fs", "node:fs/**", "node:net", "node:http", "node:https", "node:child_process"], "message": "function은 받은 값만 씁니다."}
				]
			}}}}}
		},
		{
			"includes": ["src/util/**", "!**/*.test.ts"],
			"linter": {"rules": {"style": {"noRestrictedImports": {"level": "error", "options": {
				"patterns": [
					{"group": ["../**", "./**"], "message": "절대경로로 가져옵니다."},
					{"group": ["hono", "hono/**", "@hono/**", "@/http/**"], "message": "HTTP는 route 층만 압니다."},
					{"group": ["@/module/**"], "message": "util은 도메인을 모릅니다."},
					{"group": ["drizzle-orm", "drizzle-orm/**", "@/database/**", "!@/database/database"], "message": "SQL과 표는 query만 씁니다."},
					{"group": ["@/config/**"], "message": "환경 값은 진입 파일이 읽어 넘깁니다."},
					{"group": ["node:fs", "node:fs/**", "node:net", "node:http", "node:https", "node:child_process"], "message": "function은 받은 값만 씁니다."}
				]
			}}}}}
		},
		{
			"includes": ["src/module/*/*.schema.ts", "!**/*.test.ts"],
			"linter": {"rules": {"style": {"noRestrictedImports": {"level": "error", "options": {
				"paths": {
					"@hono/zod-openapi": {"importNames": ["createRoute", "OpenAPIHono"], "message": "스키마 파일은 z만 씁니다."}
				},
				"patterns": [
					{"group": ["../**", "./**"], "message": "절대경로로 가져옵니다."},
					{"group": ["hono", "hono/**", "@hono/**", "!@hono/zod-openapi", "@/http/**"], "message": "HTTP는 route 층만 압니다."},
					{"group": ["@/module/*/*.route", "@/module/*/_service/**", "@/module/*/_query/**"], "message": "아래층은 위층을 가져오지 않습니다."},
					{"group": ["drizzle-orm", "drizzle-orm/**", "@/database/**", "!@/database/database"], "message": "SQL과 표는 query만 씁니다."},
					{"group": ["@/config/**"], "message": "환경 값은 진입 파일이 읽어 넘깁니다."}
				]
			}}}}}
		},
		{
			"includes": ["src/module/*/_constant/**", "src/module/*/_type/**", "!**/*.test.ts"],
			"linter": {"rules": {"style": {"noRestrictedImports": {"level": "error", "options": {
				"patterns": [
					{"group": ["../**", "./**"], "message": "절대경로로 가져옵니다."},
					{"group": ["hono", "hono/**", "@hono/**", "@/http/**"], "message": "HTTP는 route 층만 압니다."},
					{"group": ["@/module/*/*.route", "@/module/*/_service/**", "@/module/*/_query/**", "@/module/*/_function/**", "@/database/_sql/**"], "message": "바탕은 다른 층을 가져오지 않습니다."},
					{"group": ["drizzle-orm", "drizzle-orm/**"], "message": "표의 모양은 표 정의에서 가져옵니다."},
					{"group": ["@/database/create-database"], "message": "연결은 진입 파일만 만듭니다."},
					{"group": ["@/config/**"], "message": "환경 값은 진입 파일이 읽어 넘깁니다."}
				]
			}}}}}
		},
		{
			"includes": ["src/database/table/**", "!**/*.test.ts"],
			"linter": {"rules": {"style": {"noRestrictedImports": {"level": "error", "options": {
				"patterns": [
					{"group": ["../**", "./**"], "message": "절대경로로 가져옵니다."},
					{"group": ["hono", "hono/**", "@hono/**", "@/http/**"], "message": "HTTP는 route 층만 압니다."},
					{"group": ["@/module/*/*.route", "@/module/*/_service/**", "@/module/*/_query/**", "@/module/*/_function/**", "@/database/_sql/**"], "message": "바탕은 다른 층을 가져오지 않습니다."},
					{"group": ["@/database/create-database"], "message": "연결은 진입 파일만 만듭니다."},
					{"group": ["@/config/**"], "message": "환경 값은 진입 파일이 읽어 넘깁니다."}
				]
			}}}}}
		}
	]
}
```

**Correct (코드의 모양은 역할 폴더에만 켠 플러그인으로 잡습니다):**

```json
{
	"plugins": [
		{"path": "./lint/no-route-without-contract.grit", "includes": ["**/src/module/*/*.route.ts"]},
		{"path": "./lint/no-judgment-in-query.grit", "includes": ["**/src/module/*/_query/**", "!**/*.test.ts"]},
		{"path": "./lint/no-outer-database-in-transaction.grit", "includes": ["**/src/module/*/_service/**", "!**/*.test.ts"]},
		{"path": "./lint/no-clock.grit", "includes": ["**/src/module/*/_*/**", "**/src/database/_sql/**", "**/src/util/**", "!**/*.test.ts"]},
		{"path": "./lint/no-await-in-sql.grit", "includes": ["**/src/database/_sql/**", "!**/*.test.ts"]},
		{"path": "./lint/no-raw-sql.grit", "includes": ["**/src/**", "!**/*.test.ts"]}
	]
}
```

```grit
language js

or {
	`$router.get($path, $handler, $...)`,
	`$router.post($path, $handler, $...)`,
	`$router.put($path, $handler, $...)`,
	`$router.patch($path, $handler, $...)`,
	`$router.delete($path, $handler, $...)`,
	`$router.all($path, $handler, $...)`,
	`$router.on($method, $path, $...)`
} as $found where {
	register_diagnostic(span = $found, message = "계약 없는 주소를 만들지 않습니다. createApiRoute로 만든 계약을 openapi로 연결합니다.")
}
```

```grit
language js

or {
	`$database.transaction($...)` as $found where {
		register_diagnostic(span = $found, message = "query는 트랜잭션을 열지 않습니다. service가 엽니다.")
	},
	or {
		`return { $..., status: $status, $... }`,
		`return { $..., status: $status, $... } as const`,
		`$params => ({ $..., status: $status, $... })`,
		`$params => ({ $..., status: $status, $... } as const)`,
		`$params => ({ $..., status: $status, $... }) as const`
	} as $found where {
		$status <: or { r"\"[^\"]*\"", `$literal as const` },
		register_diagnostic(span = $found, message = "query는 거절의 까닭을 돌려주지 않습니다. 행이나 undefined를 돌려줍니다.")
	}
}
```

```grit
language js

or {
	JsStaticMemberExpression(object = $object) as $found,
	`$_($object, $...)` as $found,
	`$_<$_>($object, $...)` as $found,
	`$_?.($object, $...)` as $found,
	`new $_($object, $...)` as $found
} where {
	$found <: within JsCallExpression() as $outer where {
		$outer <: or {
			`$database.transaction($callback, $...)`,
			`$database.transaction<$_>($callback, $...)`,
			`$database?.transaction($callback, $...)`
		},
		$object <: `$database`,
		$callback <: or { JsArrowFunctionExpression(), JsFunctionExpression() },
		$found <: within $callback
	},
	$found <: not within or {
		JsArrowFunctionExpression(parameters = $parameters),
		JsFunctionExpression(parameters = $parameters),
		JsFunctionDeclaration(parameters = $parameters),
		JsMethodObjectMember(parameters = $parameters),
		JsMethodClassMember(parameters = $parameters)
	} as $scope where {
		$scope <: within $callback,
		$parameters <: contains JsIdentifierBinding() as $binding where {
			$binding <: $object,
			$binding <: not within or { TsFunctionType(), TsMethodSignatureTypeMember() }
		}
	},
	register_diagnostic(span = $found, message = "트랜잭션 안에서는 받은 transaction을 씁니다. 예: transaction.select()")
}
```

```grit
language js

or {
	`dayjs()`,
	`new Date()`,
	`Date.now()`
} as $found where {
	register_diagnostic(span = $found, message = "시각은 params의 now로 받습니다.")
}
```

```grit
language js

`await $value` as $found where {
	register_diagnostic(span = $found, message = "_sql의 조각은 실행하지 않습니다. 실행하면 모듈의 _query에 둡니다.")
}
```

```grit
language js

`sql.raw($text)` as $found where {
	register_diagnostic(span = $found, message = "값은 sql 템플릿의 매개변수로 넣습니다.")
}
```
