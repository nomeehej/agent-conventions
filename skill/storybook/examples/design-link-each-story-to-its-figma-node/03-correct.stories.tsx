// src/component/ui/search-input/search-input.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";
import {fn} from "storybook/test";

import {SearchInput} from "@/component/ui/search-input/search-input";

// -----------------------------------------------------------------------------------------------------------------------------------------
// SearchInput의 story 설정
//
// [!code ++]
// @exception  Figma 라이브러리의 목차에 `코드에만 있음`으로 표시된 컴포넌트이므로, design 링크를 두지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const meta = {
	title: "component/ui/search-input",
	component: SearchInput,
	args: {label: "검색어", value: "키보드", onChange: fn()},
} satisfies Meta<typeof SearchInput>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Filled: Story = {};
