# Configure Stylelint to Enforce These Rules

**Impact: MEDIUM (자동 검사 범위를 설정으로 고정하고 의미 판단은 리뷰에 남깁니다)**

`stylelint-config-standard`를 확장해 아래 규칙을 적용하고 기계가 확인하지 못하는 의미는 리뷰에서 판단합니다.

### 구성

| Stylelint 규칙 | 담당 컨벤션 |
| --- | --- |
| `selector-class-pattern` | `css/naming-use-block-element-modifier-syntax` |
| `max-nesting-depth` | `css/selector-limit-nesting-block-depth` |
| `keyframes-name-pattern` | `css/a11y-namespace-keyframes-and-respect-reduced-motion` |
| `property-disallowed-list`, `custom-property-pattern` | `css/values-tokenize-repeated-visual-values`의 지역 변수 금지와 `css/values-name-tokens-by-purpose`의 `app-` 접두사. 이름 패턴은 토큰 선언 파일에서만 켭니다 |
| `selector-attribute-name-disallowed-list` | `css/selector-use-pseudo-classes-for-dom-owned-states` |
| `selector-max-id` | `css/selector-use-classes-instead-of-element-selectors`. 선택은 클래스로만 합니다 |
| `selector-nested-pattern` | `css/selector-limit-nesting-block-depth`, `css/ownership-use-foreign-classes-only-under-your-own-root`. 중첩 선택자는 `&`로 시작합니다 |
| `selector-pseudo-class-disallowed-list` | `css/selector-do-not-negate-with-not` |
| `declaration-no-important` | `css/a11y-namespace-keyframes-and-respect-reduced-motion`. 전역 스타일시트에서만 허용합니다 |
| `media-feature-range-notation` | `css/layout-write-breakpoints-desktop-first`의 범위 표기. 표준 설정에 포함됩니다 |
| `no-descending-specificity` | 자손 기본 블록을 조상 규칙보다 앞에 둡니다. 표준 설정에 포함됩니다 |
| `comment-empty-line-before`, `comment-no-empty` | `comment/css-put-one-box-at-the-top-of-the-file`. `ignore`에 `"after-comment"`를 더해 줄마다 닫은 상자를 통과시킵니다. `comment-no-empty`는 상자의 빈 줄이 걸리므로 끕니다 |

`selector-disallowed-list`는 다음 세 컨벤션을 담당합니다.

- `css/ownership-use-foreign-classes-only-under-your-own-root`
- `css/selector-nest-dom-state-in-the-owning-block`
- `css/selector-use-classes-instead-of-element-selectors`

`no-duplicate-selectors`는 `css/selector-declare-each-class-in-one-block`과
`css/selector-do-not-group-classes-with-commas`의 단독 재선언을 담당합니다.
라이브러리 클래스 접두사 목록 하나를 두 규칙이 함께 씁니다.
`selector-class-pattern`은 목록의 접두사를 문법 검사에서 뺍니다.
`selector-disallowed-list`는 목록의 접두사로 시작하는 최상위 선택자를 막습니다.
라이브러리 클래스를 쓰면 그 라이브러리의 접두사를 목록에 더합니다.
목록에 없는 라이브러리 클래스는 문법 위반으로 걸리기 때문입니다.
`selector-max-combinators`와 `selector-max-type`은 넣지 않습니다.
개수만으로 우리 선택자와 라이브러리 경로를 구분할 수 없습니다.

### 도구 한계와 리뷰

| 대상 | 도구 한계 | 처리 |
| --- | --- | --- |
| 쉼표 묶음 자체 | `disallowInList`는 단독 재선언만 검사합니다 | `css/selector-do-not-group-classes-with-commas`로 판단합니다 |
| 최상위 요소 선택자 | `ownMarkupPatterns`는 `&`로 시작하는 형태만 검사합니다 | `selector-max-type`은 쓰지 않고 리뷰에서 확인합니다 |
| 파일별 소유자 하나, 다른 소유자 클래스의 블록 위치 | 다른 소유자의 블록 이름은 우리 문법과 같아 구분하지 못합니다 | 같은 블록 이름을 두 파일이 쓰는지는 `hooks/check-critical-rules.sh`가 검사합니다. 나머지는 리뷰에서 확인합니다 |
| 블록 이름에 넣은 레이어 이름 | `uiButton__root`도 문법에는 맞아 통과합니다 | 리뷰에서 확인합니다 |
| 앱 상태를 잡는 `data-*` 선택자 | 라이브러리도 `data-*`로 상태를 내므로 이름만으로는 구분하지 못합니다 | `css/selector-use-pseudo-classes-for-dom-owned-states`로 판단합니다 |
| 중첩 `@media`와 데스크톱 퍼스트 방향 | at-rule의 최상위 배치를 강제하지 못합니다 | `css/layout-group-breakpoints-at-the-file-bottom`으로 판단합니다 |
| 우리 마크업의 구조 선택자 | `:first-child`, `:nth-child()`는 클래스에도 붙습니다 | 표기만으로 구분하지 못해 리뷰에서 확인합니다 |
| 역할 이름, 승격 판단, 변형 노출, 포커스 대비 | 기계가 뜻을 판단하지 못합니다 | 리뷰에서 확인합니다 |

참고: [Stylelint 문서: 설정의 extends](https://stylelint.io/user-guide/configure/#extends),
[stylelint-config-standard: 확장하기](https://github.com/stylelint/stylelint-config-standard#extending-the-config),
[stylelint selector-disallowed-list](https://stylelint.io/user-guide/rules/selector-disallowed-list/).

**Correct (라이브러리 접두사 목록 하나로 우리 클래스 문법과 최상위 금지를 함께 정합니다):**

```js
// -----------------------------------------------------------------------------------------------------------------------------------------
// 클래스 이름 검사의 상수
//
// libraryClassPrefixes  외부 라이브러리의 접두사입니다. 새로운 라이브러리는 이 목록에 추가해야 이름의 위반으로 표시되지 않습니다.
// ownClassPattern       라이브러리의 클래스를 제외하고, block__element 또는 block__element--modifier 형식인지 확인합니다.
// ownMarkupPatterns     직접 작성한 마크업에서 금지되는 선택자입니다. 최상위의 상태 가상 클래스와 중첩된 요소 선택자입니다.
//
// @constraint  직접 작성하지 않은 마크업의 요소 선택자는 stylelint-disable 주석으로 허용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const libraryClassPrefixes = ["ant-", "rc-", "tippy-", "Mui"];
const ownClassPattern = [
	"^(?:",
	`(?:${libraryClassPrefixes.join("|")}).*`,
	"|",
	"[a-z][a-zA-Z0-9]*__[a-z][a-zA-Z0-9]*(?:--[a-z][a-zA-Z0-9]*)?",
	")$",
].join("");
const ownMarkupPatterns = [
	/^\.[\w-]+:(hover|focus|focus-visible|focus-within|active|enabled|disabled|checked|visited)/,
	/^&\s*[>+~]?\s*[a-z]/,
];

// -----------------------------------------------------------------------------------------------------------------------------------------
// Stylelint의 설정
//
// max-nesting-depth                        브레이크포인트 안에서는 상태를 한 단계 더 중첩할 수 있습니다.
// keyframes-name-pattern                   이름이 전역에서 공유되므로 블록의 이름을 포함하며, 하이픈은 금지합니다.
// no-duplicate-selectors                   쉼표 목록에 있는 선택자를 다시 선언한 경우에도 위반으로 표시됩니다.
// declaration-no-important                 움직임 감소의 전역 설정에서만 허용합니다.
// property-disallowed-list                 지역 변수의 선언을 금지합니다. var()의 사용은 허용합니다.
// selector-attribute-name-disallowed-list  상태는 수정자로 작성합니다. 라이브러리에서 사용하는 data-*는 허용합니다.
// selector-disallowed-list                 라이브러리의 클래스는 최상위가 아니라 직접 작성한 블록 안에서 &로 시작합니다.
// selector-nested-pattern                  중첩된 선택자는 &로 시작하며, 쉼표 목록의 선택자도 각각 검사합니다.
// selector-pseudo-class-disallowed-list    부정 조건은 직접 작성하지 않은 마크업에서만 stylelint-disable로 허용합니다.
// comment-empty-line-before                이어진 주석을 제외하여, 줄마다 닫는 상자를 허용합니다.
// comment-no-empty                         상자의 빈 줄을 허용합니다.
// src/style/**/*.css                       전역 스타일이므로, 클래스의 이름과 지역 변수를 검사하지 않습니다.
// custom-property-pattern                  var()의 이름도 검사되므로, 외부 변수가 없는 토큰 파일에만 적용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export default {
	extends: ["stylelint-config-standard"],
	rules: {
		"max-nesting-depth": [1, {ignoreAtRules: ["media", "supports", "container"]}],
		"keyframes-name-pattern": "^[a-z][a-zA-Z0-9]*__[a-z][a-zA-Z0-9]*$",
		"no-duplicate-selectors": [true, {disallowInList: true}],
		"declaration-no-important": true,
		"property-disallowed-list": ["/^--/"],
		"selector-attribute-name-disallowed-list": [/^aria-/],
		"selector-class-pattern": ownClassPattern,
		"selector-disallowed-list": [
			[...libraryClassPrefixes.map((prefix) => new RegExp(`^\\.${prefix}`)), ...ownMarkupPatterns],
			{splitList: true},
		],
		"selector-max-id": 0,
		"selector-nested-pattern": ["^&", {splitList: true}],
		"selector-pseudo-class-disallowed-list": ["not"],
		"comment-empty-line-before": ["always", {except: ["first-nested"], ignore: ["stylelint-commands", "after-comment"]}],
		"comment-no-empty": null,
	},
	overrides: [
		{
			files: ["src/style/**/*.css", "src/*.css"],
			rules: {
				"selector-class-pattern": null,
				"keyframes-name-pattern": null,
				"property-disallowed-list": null,
				"declaration-no-important": null,
			},
		},
		{
			files: ["src/style/token.css"],
			rules: {
				"selector-class-pattern": null,
				"property-disallowed-list": null,
				"custom-property-pattern": "^app-[a-z0-9-]+$",
			},
		},
	],
};
```

> 나머지 예시와 예외는 [full rule](../rules/09-01-tooling-configure-stylelint-to-enforce-these-rules.md)에 있습니다.
