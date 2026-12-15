// src/component/ui/fold/fold.stories.tsx
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { Fold } from "@/component/ui/fold/fold";

const meta = {
	title: "component/ui/fold",
	component: Fold,
	args: { title: "배송 정보", children: "서울시 중구 세종대로 110" },
} satisfies Meta<typeof Fold>;

export default meta;

type Story = StoryObj<typeof meta>;

// [!code ++]
export const Opened: Story = {
	play: async (context) => {
		await context.userEvent.click(context.canvas.getByRole("button", { name: "배송 정보" }));

		await expect(context.canvas.getByRole("region", { name: "배송 정보" })).toBeVisible();
	},
};
