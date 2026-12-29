// src/component/ui/button/button.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";
import {fn} from "storybook/test";

import {Button} from "@/component/ui/button/button";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름이 다른 Figma 속성
//
// [!code ++]
// Variant=Fill     variant="primary"입니다.
// [!code ++]
// Variant=Outline  variant="secondary"입니다.
// State=Disabled   disabled입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const meta = {
	title: "component/ui/button",
	component: Button,
	args: {children: "저장", variant: "primary", onClick: fn()},
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Fill: Story = {};

// [!code ++]
export const Outline: Story = {args: {variant: "secondary"}};

export const Disabled: Story = {args: {disabled: true}};
