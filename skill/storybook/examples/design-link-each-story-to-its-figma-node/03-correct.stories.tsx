// src/component/ui/search-input/search-input.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";
import {fn} from "storybook/test";

import {SearchInput} from "@/component/ui/search-input/search-input";

// [!code ++]
// 예외: Figma 라이브러리 목차에 `코드에만 있음`으로 적힌 부품이라 design 링크가 없습니다.
const meta = {
	title: "component/ui/search-input",
	component: SearchInput,
	args: {label: "검색어", value: "키보드", onChange: fn()},
} satisfies Meta<typeof SearchInput>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Filled: Story = {};
