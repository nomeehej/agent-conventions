# Shrink the Exception List

**Impact: MEDIUM (이미 있는 서버도 새 코드부터 규칙을 지키고 남은 일이 숫자로 보입니다)**

아직 규칙을 지키지 못하는 파일은 규칙을 끄지 않고 `overrides`의 `includes`에 하나씩 뺍니다.
플러그인에 걸리는 파일은 그 플러그인의 `includes`에서 뺍니다. `overrides`는 플러그인에 닿지 않습니다.
규칙을 경고로 낮추면 새 파일도 함께 느슨해집니다.

### 목록의 규칙

| 때 | 하는 일 |
| --- | --- |
| 린트를 처음 켤 때 | 걸리는 파일을 모두 목록에 적습니다. 폴더 전체를 빼지 않습니다 |
| 목록의 파일을 고칠 때 | 규칙에 맞게 고쳤으면 같은 변경에서 목록에서 뺍니다 |
| 새 파일을 만들 때 | 목록에 더하지 않습니다 |
| 옛 폴더의 파일을 역할 폴더로 처음 옮길 때 | 내용을 고치지 않고 옮겨서 걸리면 목록에 더합니다. 목록이 느는 것은 이때뿐입니다 |
| 목록에 있는 파일을 옮길 때 | 목록의 경로도 함께 바꿉니다. 개수는 그대로입니다 |
| 목록이 비었을 때 | 이 규칙은 더 적용되지 않습니다 |

### 옮기기와 고치기

| 변경 | 담는 것 |
| --- | --- |
| 옮기기 | 파일의 자리와 가져오기 경로만 바꿉니다. 함수의 내용을 고치지 않습니다 |
| 고치기 | 한 동작의 SQL과 판단을 층에 맞게 나눕니다. 자리는 바꾸지 않습니다 |

둘을 한 변경에 섞지 않습니다.
옮긴 줄에 고친 줄이 묻혀서 잠금의 순서가 바뀐 것을 리뷰에서 놓칩니다.

**Requires selected:** `tooling-block-layer-violations-with-lint` (함께 적용)

**Incorrect 1 (규칙을 경고로 낮춰서 새 파일이 어겨도 검사가 통과합니다):**

```json
{
	"overrides": [
		{
			"includes": ["src/module/*/_service/**", "!**/*.test.ts"],
			"linter": {"rules": {"style": {"noRestrictedImports": {"level": "warn", "options": {
				"patterns": [
					{"group": ["../**", "./**"], "message": "절대경로로 가져옵니다."},
					{"group": ["hono", "hono/**", "@hono/**", "@/http/**"], "message": "HTTP는 route 층만 압니다."},
					{"group": ["@/module/*/*.route"], "message": "route 파일을 가져오는 곳은 app.ts 하나입니다."},
					{"group": ["drizzle-orm", "drizzle-orm/**", "@/database/**", "!@/database/database"], "message": "SQL과 표는 query만 씁니다."},
					{"group": ["@/config/**"], "message": "환경 값은 진입 파일이 읽어 넘깁니다."}
				]
			}}}}}
		}
	]
}
```

**Correct 1 (지키지 못하는 파일만 이름으로 빼서 나머지는 바로 막힙니다):**

```json
{
	"overrides": [
		{
			"includes": [
				"src/module/*/_service/**",
				"!**/*.test.ts",
				"!src/module/order/_service/settle-order.ts",
				"!src/module/stock/_service/import-stocks.ts"
			],
			"linter": {"rules": {"style": {"noRestrictedImports": {"level": "error", "options": {
				"patterns": [
					{"group": ["../**", "./**"], "message": "절대경로로 가져옵니다."},
					{"group": ["hono", "hono/**", "@hono/**", "@/http/**"], "message": "HTTP는 route 층만 압니다."},
					{"group": ["@/module/*/*.route"], "message": "route 파일을 가져오는 곳은 app.ts 하나입니다."},
					{"group": ["drizzle-orm", "drizzle-orm/**", "@/database/**", "!@/database/database"], "message": "SQL과 표는 query만 씁니다."},
					{"group": ["@/config/**"], "message": "환경 값은 진입 파일이 읽어 넘깁니다."}
				]
			}}}}}
		}
	]
}
```

> 나머지 예시와 예외는 [full rule](../rules/07-02-tooling-shrink-the-exception-list.md)에 있습니다.
