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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 저장 버튼의 story
//
// Idle  isBusy가 전달되지 않은 상태입니다. 속성에 이름이 없으므로, Busy의 반대말을 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
// [!code ++]
export const Idle: Story = {};

export const Busy: Story = {args: {isBusy: true}};
