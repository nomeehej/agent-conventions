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
