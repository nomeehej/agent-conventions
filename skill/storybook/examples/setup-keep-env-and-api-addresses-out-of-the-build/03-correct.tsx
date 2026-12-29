// .storybook/preview.tsx
import type {Preview} from "@storybook/react-vite";
import {mocked, sb} from "storybook/test";

import {AppProviders} from "@/app-providers";
import {getToday} from "@/util/date/get-today";

import "@/style/token.css";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 오늘 날짜의 모의 함수
//
// @constraint  값은 story의 beforeEach에서 지정하며, 지정하지 않은 경우 원래의 함수가 실행됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
// [!code ++]
sb.mock("../src/util/date/get-today.ts", {spy: true});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모든 story의 공통 설정
//
// beforeEach  story에서 지정한 값을 초기화합니다. Storybook의 자동 초기화에는 호출 기록만 포함됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const preview: Preview = {
	parameters: {layout: "centered"},
	decorators: [
		(Story) => (
			<AppProviders>
				<Story />
			</AppProviders>
		),
	],
	// [!code ++]
	beforeEach: () => {
		mocked(getToday).mockReset();
	},
};

export default preview;
