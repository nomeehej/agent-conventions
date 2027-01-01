---
layer: brief
---

# Figma 라이브러리와 같은 사이드바 정렬 순서

`storySort`는 `{method: "alphabetical", order: ["component", ["ui", "widget"]]}` 하나이고 `includeNames`를 켜지
않습니다.
story는 meta 기본값 story부터 Figma 속성 패널의 값 차례로 씁니다.

묶음은 `ui` 다음 `widget`이고 묶음 안 부품은 이름순이라 Figma 라이브러리의 부품 페이지 차례와 같습니다.
`includeNames`를 켜지 않으면 한 파일의 story는 export 차례로 섭니다.

참고: [Storybook 문서: story 정렬](https://storybook.js.org/docs/writing-stories/naming-components-and-hierarchy).

**Incorrect 1 (story 이름까지 이름순으로 정렬해 Figma 값 차례가 흩어집니다):**

```tsx
// .storybook/preview.tsx
import type {Preview} from "@storybook/react-vite";

const preview: Preview = {
	parameters: {
		options: {
			storySort: {method: "alphabetical", includeNames: true},
		},
	},
};

export default preview;
```

**Correct 1 (묶음과 부품만 정렬하고 story는 파일에 쓴 차례로 둡니다):**

```tsx
// .storybook/preview.tsx
import type {Preview} from "@storybook/react-vite";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모든 story의 공통 설정
//
// storySort  Figma 라이브러리의 컴포넌트 페이지와 같은 순서로 정렬합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const preview: Preview = {
	parameters: {
		options: {
			storySort: {method: "alphabetical", order: ["component", ["ui", "widget"]]},
		},
	},
};

export default preview;
```
