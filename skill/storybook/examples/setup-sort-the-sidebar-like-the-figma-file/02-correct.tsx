// .storybook/preview.tsx
import type {Preview} from "@storybook/react-vite";

const preview: Preview = {
	parameters: {
		options: {
			// Figma 라이브러리의 부품 페이지 차례와 맞춥니다.
			// [!code ++]
			storySort: {method: "alphabetical", order: ["component", ["ui", "widget"]]},
		},
	},
};

export default preview;
