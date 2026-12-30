# Configure Biome to Enforce the Mechanical Rules

**Impact: MEDIUM (자동 검사와 리뷰의 역할을 구분해 판단이 필요한 내용에 집중합니다)**

기계적으로 판정할 수 있는 규칙은 아래 Biome 설정으로 검사합니다.
의미 판단은 리뷰에서 확인합니다.

### 구성

| Biome 규칙 | 담당 컨벤션 |
| --- | --- |
| `style/noEnum`, `style/useAsConstAssertion` | `typescript/types-replace-enum-with-as-const-objects` |
| `style/noRestrictedImports` | `typescript/naming-import-by-absolute-path`. 심볼 없는 상대경로 예외는 `./*.css` 패턴으로 근사합니다 |
| `style/useImportType`, `style/noDefaultExport`, `performance/noNamespaceImport`, `performance/noBarrelFile`, `performance/noReExportAll` | `typescript/naming-use-direct-imports-and-public-entry-points`의 가져오기, 이름 붙인 내보내기, 배럴 제한 |
| `style/useNamingConvention`, `style/useFilenamingConvention` | `typescript/naming-use-consistent-file-and-symbol-naming`의 심볼, 파일 표기 |
| `style/useConsistentArrowReturn`의 `style: "asNeeded"` | `typescript/functions-declare-functions-as-arrow-consts`의 식 본문. 식 하나만 돌려주는 블록 본문을 고칩니다 |
| `style/noParameterAssign`, `style/useConst`, `style/noNestedTernary` | `typescript/functions-avoid-imperative-assembly-in-wide-scopes`의 재할당, 중첩 삼항 제한 |
| `correctness/noUnusedFunctionParameters` | `typescript/types-mark-unused-parameters-with-underscore` |
| `complexity/useMaxParams` | `typescript/functions-use-named-object-params-for-complex-signatures`. `max`는 5입니다. 라이브러리 콜백이 매개변수를 다섯까지 넘기기 때문입니다 |
| `style/noMagicNumbers` | `typescript/values-declare-meaningful-numbers` |
| `suspicious/noExplicitAny`, `style/noNonNullAssertion` | `typescript/types-narrow-unknown-instead-of-asserting` |
| `plugins`의 GritQL 파일 | `typescript/absence-expose-optional-values-instead-of-silent-fallbacks`의 `??`, `\|\|` 오른쪽 리터럴과 이어진 `??`. `[]`와 조회 바로 뒤의 `0`, `""`는 통과합니다 |

`recommended`에 이미 든 규칙도 담당 컨벤션을 드러내려고 설정에 명시합니다.

### 도구 한계와 리뷰

| 대상 | 도구 한계 | 처리 |
| --- | --- | --- |
| 모듈 `const`, 객체 키의 역할 | 허용된 `snake_case`는 불변 데이터 상수와 그 키에만 적용됨 | 함수, 스키마, 요청 객체와의 구분은 리뷰합니다 |
| 허용된 `PascalCase`의 용도 | 합성 컴포넌트의 `{Root, Header, Footer}`와 컴포넌트 선언 때문에 허용됨 | 일반 함수, 지역 변수의 `camelCase`는 리뷰합니다 |
| 폴더 이름 | 단수 `kebab-case`는 파일 이름 검사 대상이 아님 | 리뷰합니다 |
| `const` 화살표 선언 자체 | `function` 선언을 막는 규칙이 없음 | `typescript/functions-declare-functions-as-arrow-consts`에 따라 리뷰합니다 |
| 넓은 스코프에서 `push`로 누적 | `useConst`는 재할당만 확인함 | 리뷰합니다 |
| 선언 초기값, 객체 속성 값, 기본 매개변수의 정책 숫자 | `noMagicNumbers`가 검사에서 제외함 | 리뷰합니다 |
| `10`, `24`, `60` 같은 허용 목록 숫자 | 정책 숫자여도 통과함 | 리뷰합니다 |
| 객체 구조분해 | 대응 검사가 없음 | `typescript/values-read-objects-through-chains`에 따라 리뷰합니다 |
| `.sort(` 호출 | 대응 검사가 없음 | `typescript/values-prefer-immutable-array-sorting`에 따라 리뷰합니다 |
| 사용하지 않는 매개변수를 아예 생략 | 검사는 남겨 둔 매개변수만 봄 | 리뷰합니다 |
| 매개변수가 넷이나 다섯인 직접 선언한 함수 | `useMaxParams`의 `max`가 라이브러리 콜백에 맞춰 5임 | 객체 매개변수로 묶었는지 리뷰합니다 |
| `as`, `@ts-expect-error` | 의도를 구분하지 못함 | 위의 타입 좁히기 규칙에 따라 리뷰합니다 |
| 상자의 위치와 모양, 블록 주석 | Biome에 주석 규칙이 없음 | `comment/tooling-check-boxes-with-a-script`가 정한 스크립트로 검사합니다 |
| `if`의 형식과 빈 줄 | `style/useBlockStatements`는 중괄호를 늘 요구하고, 빈 줄을 보는 규칙은 없음 | 아래 `check.mjs`로 검사합니다 |
| 합치거나 옮길 지역 함수 | 함수로 둘 까닭은 구문만으로 알 수 없음 | 아래 `check.mjs --notice`가 표시한 후보를 리뷰합니다 |
| `config/env.ts` 밖의 `import.meta.env`, `process.env` | 대응 검사가 없음 | `typescript/naming-read-environment-values-through-config-env`에 따라 리뷰합니다 |

기본 매개변수, 삼항, 음수 리터럴(`?? -1`), 템플릿 리터럴, 문자열 연결의 대체값은 리뷰합니다.
GritQL 검사 밖이기 때문입니다.
빈 값이 없을 때도 사실인지와 이어진 `||`도 리뷰합니다.

### `if` 검사

이 스킬 폴더의 `check.mjs`가 `typescript/functions-declare-functions-as-arrow-consts`의 분기 형식과 빈 줄을 검사합니다.
명령은 프로젝트 루트에서 실행하는 `node <스킬 폴더>/check.mjs src` 하나입니다.
`oxc-parser`를 개발 의존성으로 둡니다.
문장이 끝나는 자리와 `if`가 보는 이름은 구문을 읽어야 알 수 있기 때문입니다.
줄 너비는 `biome.json`에서 파일마다 읽습니다.
`overrides`에 경로가 맞는 항목이 있으면 Biome처럼 `lineWidth`를 적은 마지막 항목의 값을 씁니다.
`biome.jsonc`와 `extends`로 가져온 설정은 읽지 않으므로 `lineWidth`는 프로젝트의 `biome.json`에 적습니다.
위반이 있으면 종료 코드가 1이라 커밋 훅이나 CI에 그대로 넣습니다.

### 지역 함수의 알림

`node <스킬 폴더>/check.mjs --notice <파일>`은 `typescript/functions-extract-helpers-only-when-the-boundary-is-real`의
후보를 함께 표시합니다.
알림은 위반이 아니며 종료 코드를 바꾸지 않습니다.
함수를 합치거나 쓰는 자리로 옮길지는 리뷰에서 정합니다.

| 후보 | 확인할 내용 |
| --- | --- |
| 다른 지역 함수를 부르는 지역 함수 | 여러 함수가 같은 판정을 부르면 결과를 한 번만 만들어 전달할 수 있는지 봅니다 |
| 한 번만 쓰이는 지역 함수 | 부르는 자리에 그대로 적을 수 있는지 봅니다 |

두 곳 이상에서 쓰는 지역 함수는 다른 함수를 불러 표시된 경우에도 쓰는 자리에 풀어 적지 않습니다.

다음 함수는 표시하지 않습니다.

- 프롭스, 인자, 반환값으로 전달하는 함수와 `handle*` 함수
- 한 번만 쓰여도 함수로 두는 함수: 분기 셋 이상인 판정, 타입 가드, 재귀, 제너레이터, 동기 함수에서 부르는 비동기 함수
- 쓰는 자리로 옮기면 콜백과 블록이 네 단계를 넘게 겹치는 함수

전달받은 파일 전체를 검사하므로, 이번 변경에서 추가하지 않은 함수도 표시됩니다.

### ESLint 병용 설정

ESLint를 함께 쓰는 프로젝트는 `@stylistic/multiline-comment-style`을 `separate-lines`, `checkJSDoc: true`로 켭니다.
여러 줄 블록 주석과 JSDoc을 `//` 줄 주석으로 바꾸게 합니다.
한 줄 `/* */`와 상자의 모양은 이 규칙이 보지 않으므로 `comment/tooling-check-boxes-with-a-script`로 검사합니다.

### 설정 예외

| 설정 예외 | 적용 범위와 이유 |
| --- | --- |
| 테스트의 `noMagicNumbers` 해제 | Vitest의 `*.test.ts`, `*.test.tsx`와 Playwright의 `*.spec.ts`에 적용합니다. 표본값, 경계값, 기대값은 소스가 이름을 붙였어도 `typescript/values-declare-meaningful-numbers`에 따라 테스트에 직접 적기 때문입니다 |
| 도구 설정 파일의 `noDefaultExport` 해제 | `vite.config.ts`처럼 도구가 `default`를 요구하는 진입점에 적용합니다. 내보내기 규칙의 예외를 설정에 반영합니다 |

참고: [ESLint Stylistic 문서: multiline-comment-style](https://eslint.style/rules/multiline-comment-style),
[Biome 문서: 린터 플러그인(GritQL)](https://biomejs.dev/linter/plugins/).

**Correct (컨벤션 항목을 설정으로 고정합니다):**

```json
{
	"linter": {
		"enabled": true,
		"rules": {
			"preset": "recommended",
			"complexity": {"useMaxParams": {"level": "error", "options": {"max": 5}}},
			"correctness": {"noUnusedFunctionParameters": "error"},
			"suspicious": {"noExplicitAny": "error"},
			"performance": {"noNamespaceImport": "error", "noBarrelFile": "error", "noReExportAll": "error"},
			"style": {
				"noDefaultExport": "error",
				"noEnum": "error",
				"noMagicNumbers": "error",
				"noNestedTernary": "error",
				"useAsConstAssertion": "error",
				"noNonNullAssertion": "error",
				"noParameterAssign": "error",
				"useConst": "error",
				"useImportType": "error",
				"useConsistentArrowReturn": {"level": "error", "options": {"style": "asNeeded"}},
				"useFilenamingConvention": {
					"level": "error",
					"options": {"filenameCases": ["kebab-case"]}
				},
				"noRestrictedImports": {
					"level": "error",
					"options": {
						"patterns": [
							{"group": ["../**", "./**", "!./*.css"], "message": "Import with the absolute alias. Only a bare file import may use ./ for the same folder."}
						]
					}
				},
				"useNamingConvention": {
					"level": "error",
					"options": {
						"strictCase": false,
						"conventions": [
							{"selector": {"kind": "typeLike"}, "formats": ["PascalCase"]},
							{"selector": {"kind": "const", "scope": "global"}, "formats": ["camelCase", "PascalCase", "snake_case"]},
							{"selector": {"kind": "objectLiteralProperty"}, "formats": ["camelCase", "PascalCase", "snake_case"]},
							{"selector": {"kind": "typeProperty"}, "formats": ["camelCase"]},
							{"selector": {"kind": "variable"}, "formats": ["camelCase", "PascalCase"]}
						]
					}
				}
			}
		}
	},
	"overrides": [
		{
			"includes": ["**/*.test.ts", "**/*.test.tsx", "**/*.spec.ts"],
			"linter": {"rules": {"style": {"noMagicNumbers": "off"}}}
		},
		{
			"includes": ["**/*.config.ts", "**/*.config.js"],
			"linter": {"rules": {"style": {"noDefaultExport": "off"}}}
		}
	]
}
```

> 나머지 예시와 예외는 [full rule](../rules/07-01-tooling-configure-biome-to-enforce-these-rules.md)에 있습니다.
