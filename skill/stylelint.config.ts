// -----------------------------------------------------------------------------------------------------------------------------------------
// Correct 예제 CSS의 린트 설정
//
// custom-property-pattern   `--mui-shape-borderRadius`와 같은 라이브러리의 변수도 예제에 사용되므로 제외합니다.
// property-disallowed-list  css 5장과 typescript 4장은 토큰을 선언하는 규칙의 예제이므로 제외합니다.
// declaration-no-important  css 7장과 react 11장은 움직임 감소를 전역에 적용하는 `!important`가 필요하므로 제외합니다.
//
// @constraint  실제 프로젝트의 설정에서는 custom-property-pattern을 `token.css`에만 적용합니다.
// @constraint  실제 프로젝트의 설정에서는 property-disallowed-list와 declaration-no-important를 `src/style/**`에서 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export default {
	extends: ["./css/examples/09-01/01-correct.js"],
	rules: {"custom-property-pattern": null},
	overrides: [
		{files: ["**/css/examples/05-*/*.css", "**/typescript/examples/04-*/*.css"], rules: {"property-disallowed-list": null}},
		{files: ["**/css/examples/07-*/*.css", "**/react/examples/11-*/*.css"], rules: {"declaration-no-important": null}},
	],
};
