// src/component/ui/text-field/text-field.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";
import {fn} from "storybook/test";

import {TextField} from "@/component/ui/text-field/text-field";

const meta = {
	title: "component/ui/text-field",
	component: TextField,
	args: {label: "상품명", value: "무선 키보드", placeholder: "상품명을 입력하세요", onChange: fn()},
} satisfies Meta<typeof TextField>;

export default meta;

type Story = StoryObj<typeof meta>;

// [!code ++]
export const Filled: Story = {};

// [!code ++]
export const Placeholder: Story = {args: {value: ""}};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 오류 상태의 story
//
// ErrorStory  전역의 Error와 이름이 겹치지 않도록, 내보낼 때 Error로 이름을 변경합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const ErrorStory: Story = {args: {error: true, helperText: "상품명을 입력하세요"}};
// [!code ++]
export {ErrorStory as Error};
