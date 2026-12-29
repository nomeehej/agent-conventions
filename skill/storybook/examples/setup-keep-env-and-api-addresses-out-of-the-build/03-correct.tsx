// .storybook/preview.tsx
import type {Preview} from "@storybook/react-vite";
import {mocked, sb} from "storybook/test";

import {AppProviders} from "@/app-providers";
import {getToday} from "@/util/date/get-today";

import "@/style/token.css";

// 값은 story의 beforeEach에서 정합니다.
// 정하지 않은 story는 원래 구현을 씁니다.
// [!code ++]
sb.mock("../src/util/date/get-today.ts", {spy: true});

const preview: Preview = {
	parameters: {layout: "centered"},
	decorators: [
		(Story) => (
			<AppProviders>
				<Story />
			</AppProviders>
		),
	],
	// story가 정한 값을 되돌립니다. Storybook은 모듈 mock의 호출 기록만 지우기 때문입니다.
	// [!code ++]
	beforeEach: () => {
		mocked(getToday).mockReset();
	},
};

export default preview;
