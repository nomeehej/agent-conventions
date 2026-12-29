// src/component/ui/date-picker/date-picker.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";
import {expect, fn, mocked, screen, waitFor} from "storybook/test";

import {DatePicker} from "@/component/ui/date-picker/date-picker";
import {getToday} from "@/util/date/get-today";

const meta = {
	title: "component/ui/date-picker",
	component: DatePicker,
	args: {label: "주문일", value: "2026-05-30", onChange: fn()},
	// [!code ++]
	beforeEach: () => {
		mocked(getToday).mockReturnValue("2026-05-30");
	},
} satisfies Meta<typeof DatePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Filled: Story = {};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 달력이 열린 상태의 story
//
// @caution  달력은 body에 렌더링되므로, canvas가 아니라 screen에서 찾습니다.
// @caution  MUI의 전환 효과가 끝난 후에 표시되므로, 달력이 표시될 때까지 기다립니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const Open: Story = {
	// [!code ++]
	play: async (context) => {
		await context.userEvent.click(context.canvas.getByRole("button", {name: "달력 열기"}));

		await waitFor(() => expect(screen.getByRole("dialog")).toBeVisible());
	},
};
