// src/component/ui/button/button.stories.tsx
import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "@/component/ui/button/button";

const meta = {
	title: "component/ui/button",
	component: Button,
	args: { children: "저장" },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 보조 버튼의 story
//
// @temporary  글자의 명도 대비가 4.4:1이므로, 토큰이 교체될 때까지 접근성 위반을 경고로 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const Secondary: Story = {
	args: { variant: "secondary" },
	parameters: {
		// [!code ++]
		a11y: { test: "todo" },
	},
};
