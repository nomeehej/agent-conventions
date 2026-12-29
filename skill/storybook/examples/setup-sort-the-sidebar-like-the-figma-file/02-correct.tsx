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
			// [!code ++]
			storySort: {method: "alphabetical", order: ["component", ["ui", "widget"]]},
		},
	},
};

export default preview;
