// src/component/ui/button/button.stories.tsx
import type {Meta} from "@storybook/react-vite";
import {fn} from "storybook/test";

import {Button} from "@/component/ui/button/button";

// [!code ++]
// -----------------------------------------------------------------------------------------------------------------------------------------
// [!code ++]
// 이름이 다른 Figma 속성
//
// [!code ++]
// Variant=Fill     variant="primary"입니다.
// [!code ++]
// Variant=Outline  variant="secondary"입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const meta = {
	title: "component/ui/button",
	component: Button,
	args: {children: "저장", variant: "primary", onClick: fn()},
} satisfies Meta<typeof Button>;

export default meta;
