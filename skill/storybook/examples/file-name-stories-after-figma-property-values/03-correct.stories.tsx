// src/component/ui/divider/divider.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";

import {Divider} from "@/component/ui/divider/divider";

const meta = {
	title: "component/ui/divider",
	component: Divider,
} satisfies Meta<typeof Divider>;

export default meta;

type Story = StoryObj<typeof meta>;

// [!code ++]
export const Default: Story = {};
