// src/component/ui/save-button/save-button.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";
import {fn} from "storybook/test";

import {SaveButton} from "@/component/ui/save-button/save-button";

const meta = {
	title: "component/ui/save-button",
	component: SaveButton,
	args: {onClick: fn()},
} satisfies Meta<typeof SaveButton>;

export default meta;

type Story = StoryObj<typeof meta>;

// isBusy를 주지 않은 값에는 낱말이 없어 Busy의 반대 낱말로 부릅니다.
// [!code ++]
export const Idle: Story = {};

export const Busy: Story = {args: {isBusy: true}};
