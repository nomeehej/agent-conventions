// -----------------------------------------------------------------------------------------------------------------------------------------
// Correct 예제 CSS의 린트 설정
//
// comment-empty-line-before  줄 표기 주석(`/* [!code ++] */`)은 대상 줄의 바로 위에 있어야 하므로 제외합니다.
// custom-property-pattern    `--mui-shape-borderRadius`와 같은 라이브러리의 변수도 예제에 사용되므로 제외합니다.
// property-disallowed-list   `values-*`는 토큰을 선언하는 규칙의 예제이므로 제외합니다.
// declaration-no-important   `a11y-*`는 움직임 감소를 전역에 적용하는 `!important`가 필요하므로 제외합니다.
//
// @constraint  실제 프로젝트의 설정에서는 custom-property-pattern을 `token.css`에만 적용합니다.
// @constraint  실제 프로젝트의 설정에서는 property-disallowed-list와 declaration-no-important를 `src/style/**`에서 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export default {
	extends: ["./css/examples/tooling-configure-stylelint-to-enforce-these-rules/01-correct.js"],
	rules: {
		"comment-empty-line-before": null,
		"custom-property-pattern": null,
	},
	overrides: [
		{
			files: ["**/values-*/*.css"],
			rules: {"property-disallowed-list": null},
		},
		{
			files: ["**/a11y-*/*.css"],
			rules: {"declaration-no-important": null},
		},
	],
};
