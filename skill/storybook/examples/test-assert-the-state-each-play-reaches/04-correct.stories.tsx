// src/component/ui/date-picker/date-picker.stories.tsx
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { DatePicker } from "@/component/ui/date-picker/date-picker";

const meta = {
	title: "component/ui/date-picker",
	component: DatePicker,
	args: { label: "시작일", value: "", onChange: fn() },
} satisfies Meta<typeof DatePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 달력이 열린 상태의 story
//
// @caution  전환 효과가 끝나기 전에는 opacity가 0이므로, 달력이 표시될 때까지 기다립니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const Open: Story = {
	play: async (context) => {
		await context.userEvent.click(context.canvas.getByRole("button", { name: "달력 열기" }));
		const grid = await screen.findByRole("grid");

		// [!code ++]
		await waitFor(() => expect(grid).toBeVisible());
	},
};
