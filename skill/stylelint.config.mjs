export default {
	extends: ["./css/examples/tooling-configure-stylelint-to-enforce-these-rules/01-correct.js"],
	rules: {
		// 줄 표기 주석(`/* [!code ++] */`)이 표시할 줄 바로 위에 붙어야 해서 끕니다.
		"comment-empty-line-before": null,
		// 예제는 라이브러리 변수(`--mui-shape-borderRadius`)를 소비하기도 합니다.
		// 실제 설정은 token.css에만 이 규칙을 둡니다.
		"custom-property-pattern": null,
	},
	overrides: [
		{
			// 토큰을 선언하는 규칙의 예제입니다. 실제 설정은 src/style/**에 같은 예외를 둡니다.
			files: ["**/values-*/*.css"],
			rules: {"property-disallowed-list": null},
		},
		{
			// 움직임 감소 전역 처리에 쓰는 !important입니다.
			// 실제 설정은 src/style/**에 같은 예외를 둡니다.
			files: ["**/a11y-*/*.css"],
			rules: {"declaration-no-important": null},
		},
	],
};
