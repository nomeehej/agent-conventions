---
layer: full
readWhen: `biome.json`의 lint 규칙을 넣거나 바꿀 때
---

# Biome 자동 검사 규칙 설정

기계로 판정할 수 있는 규칙은 Biome 설정과 `node <스킬 폴더>/check.ts src`로 검사합니다.

의미 판단은 리뷰에서 확인합니다.

## 구성

| Biome 규칙 | 담당 컨벤션 |
| --- | --- |
| `style/noEnum`, `style/useAsConstAssertion` | 1.6 |
| `style/noRestrictedImports` | 2.5. 심볼 없는 상대경로 예외는 `./*.css` 패턴으로 근사합니다 |
| `style/useImportType`, `style/noDefaultExport`, `performance/noNamespaceImport`, `performance/noBarrelFile`, `performance/noReExportAll` | 2.4의 가져오기, 이름 붙인 내보내기, 배럴 제한 |
| `style/useNamingConvention`, `style/useFilenamingConvention` | 2.3의 심볼, 파일 표기 |
| `style/useConsistentArrowReturn`의 `style: "asNeeded"` | 3.1의 식 본문. 식 하나만 돌려주는 블록 본문을 고칩니다 |
| `style/noParameterAssign`, `style/useConst`, `style/noNestedTernary` | 3.7의 재할당, 중첩 삼항 제한 |
| `correctness/noUnusedFunctionParameters` | 1.4 |
| `complexity/useMaxParams` | 3.2. `max`는 5입니다. 라이브러리 콜백이 매개변수를 다섯까지 넘기기 때문입니다 |
| `style/noMagicNumbers` | 4.4 |
| `suspicious/noExplicitAny`, `style/noNonNullAssertion` | 1.5 |
| `plugins`의 GritQL 파일 | 5.1의 `??`, `\|\|` 오른쪽 리터럴과 이어진 `??`. `[]`와 조회 바로 뒤의 `0`, `""`는 통과합니다 |

`recommended`에 이미 든 규칙도 담당 컨벤션을 드러내려고 설정에 명시합니다.

## 도구 한계와 리뷰

| 대상 | 도구 한계 | 처리 |
| --- | --- | --- |
| 모듈 `const`, 객체 키의 역할 | 허용된 `snake_case`는 불변 데이터 상수와 그 키에만 적용됨 | 함수, 스키마, 요청 객체와의 구분은 리뷰합니다 |
| 허용된 `PascalCase`의 용도 | 합성 컴포넌트의 `{Root, Header, Footer}`와 컴포넌트 선언 때문에 허용됨 | 일반 함수, 지역 변수의 `camelCase`는 리뷰합니다 |
| 폴더 이름 | 단수 `kebab-case`는 파일 이름 검사 대상이 아님 | 리뷰합니다 |
| `const` 화살표 선언 자체 | Biome에 `function` 선언을 막는 규칙이 없음 | `check.ts --rule 3.1`로 검사합니다 |
| 넓은 스코프에서 `push`로 누적 | `useConst`는 재할당만 확인함 | `check.ts --rule 3.7`로 검사합니다 |
| 선언 초기값, 객체 속성 값, 기본 매개변수의 정책 숫자 | `noMagicNumbers`가 검사에서 제외함 | 리뷰합니다 |
| `10`, `24`, `60` 같은 허용 목록 숫자 | 정책 숫자여도 통과함 | 리뷰합니다 |
| 객체 구조분해 | Biome에 대응 규칙이 없음 | `check.ts --rule 4.3`으로 검사합니다 |
| `.sort(` 호출 | Biome에 대응 규칙이 없음 | `check.ts --rule 4.1`로 검사합니다 |
| 사용하지 않는 매개변수를 아예 생략 | 검사는 남겨 둔 매개변수만 봄 | 리뷰합니다 |
| 매개변수가 넷이나 다섯인 직접 선언한 함수 | `useMaxParams`의 `max`가 라이브러리 콜백에 맞춰 5임 | `check.ts --rule 3.2`로 검사합니다 |
| `as`, `@ts-expect-error` | 의도를 구분하지 못함 | 위의 타입 좁히기 규칙에 따라 리뷰합니다 |
| 상자의 위치와 모양, 블록 주석 | Biome에 주석 규칙이 없음 | comment 9.1이 정한 스크립트로 검사합니다 |
| `if`의 형식과 빈 줄 | `style/useBlockStatements`는 중괄호를 늘 요구하고, 빈 줄을 보는 규칙은 없음 | 아래 `check.ts`로 검사합니다 |
| 합치거나 옮길 지역 함수 | 함수로 둘 까닭은 구문만으로 알 수 없음 | 아래 `check.ts --notice`가 표시한 후보를 리뷰합니다 |
| `config/env.ts` 밖의 `import.meta.env`, `process.env` | Biome에 대응 규칙이 없음 | `check.ts --rule 2.6`으로 검사합니다 |

기본 매개변수, 삼항, 음수 리터럴(`?? -1`), 템플릿 리터럴, 문자열 연결의 대체값은 리뷰합니다.
GritQL 검사 밖이기 때문입니다.
빈 값이 없을 때도 사실인지와 이어진 `||`도 리뷰합니다.

## `if` 검사

이 스킬 폴더의 `check.ts`가 3.1의 분기 형식과 빈 줄을 검사합니다.
명령은 프로젝트 루트에서 실행하는 `node <스킬 폴더>/check.ts src` 하나입니다.
`oxc-parser`를 개발 의존성으로 둡니다. Node 22.18.0 이상이 필요합니다.
문장이 끝나는 자리와 `if`가 보는 이름은 구문을 읽어야 알 수 있기 때문입니다.
줄 너비는 `biome.json`에서 파일마다 읽습니다.
`overrides`에 경로가 맞는 항목이 있으면 Biome처럼 `lineWidth`를 적은 마지막 항목의 값을 씁니다.
`biome.jsonc`와 `extends`로 가져온 설정은 읽지 않으므로 `lineWidth`는 프로젝트의 `biome.json`에 적습니다.
위반이 있으면 종료 코드가 1이라 커밋 훅이나 CI에 그대로 넣습니다.

## 규칙 번호의 검사

`--rule`에 번호를 쉼표로 이어 적으면 그 규칙의 검사를 더합니다.
`node <스킬 폴더>/check.ts --rule 1.7,2.2,2.6,3.1,3.2,3.7,4.1,4.3,4.7 src`는 번호가 있는 검사를 모두 켭니다.
검사가 보는 범위는 `SKILL.md`의 `검사:` 줄에 적혀 있습니다.

## 지역 함수의 알림

`node <스킬 폴더>/check.ts --notice <파일>`은 3.3의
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

## ESLint 병용 설정

ESLint를 함께 쓰는 프로젝트는 `@stylistic/multiline-comment-style`을 `separate-lines`, `checkJSDoc: true`로 켭니다.
여러 줄 블록 주석과 JSDoc을 `//` 줄 주석으로 바꾸게 합니다.
한 줄 `/* */`와 상자의 모양은 이 규칙이 보지 않으므로 comment 9.1로 검사합니다.

## 설정 예외

| 설정 예외 | 적용 범위와 이유 |
| --- | --- |
| 테스트의 `noMagicNumbers` 해제 | Vitest의 `*.test.ts`, `*.test.tsx`와 Playwright의 `*.spec.ts`에 적용합니다. 표본값, 경계값, 기대값은 소스가 이름을 붙였어도 4.4에 따라 테스트에 직접 적기 때문입니다 |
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

**Correct (`??`, `||` 오른쪽 리터럴과 이어진 `??`는 GritQL 플러그인으로 잡습니다):**

```json
{
	"plugins": ["./no-literal-fallback.grit"]
}
```

```grit
language js

or {
	`$left ?? $right`,
	`$left || $right`
} where {
	or {
		and {
			$right <: or { string(), number(), `true`, `false`, `{}` },
			not and {
				$right <: or { `0`, `""` },
				$left <: or { `$map.get($key)`, `$list[$index]`, `$list?.[$index]`, `$list.at($index)`, `$list.find($test)` }
			},
			register_diagnostic(span = $right, message = "Do not put a literal on the right of ?? or ||. Reference a declared name, or write 0 or \"\" right after a lookup.")
		},
		and {
			$left <: `$first ?? $second`,
			register_diagnostic(span = $left, message = "Do not chain ??. Resolve the sources in order in a function with return branches.")
		}
	}
}
```
