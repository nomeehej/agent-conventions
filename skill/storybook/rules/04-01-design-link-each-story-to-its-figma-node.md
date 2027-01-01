---
layer: brief
---

# story와 같은 상태인 Figma 노드를 `parameters.design`에 연결

story마다 `parameters.design`에 같은 상태인 Figma 노드 URL을 `node-id`까지 두고, meta, 페이지,
섹션 링크는 두지 않습니다.
master가 없는 부품은 링크 없이 meta 위 상자에 코드에만 있음을 `@exception`으로 적습니다.

페이지, 섹션, 파일 링크는 열어도 어느 상태인지 모르기 때문입니다.

| 링크를 두는 위치 | 가리키는 노드 |
| --- | --- |
| 속성 값 story | 그 값의 variant 노드입니다 |
| 값 둘을 합친 story | 그 값들을 합친 variant 노드입니다 |
| `examples` 칸 story | 같은 이름의 `examples` 칸 노드입니다 |
| meta | 두지 않습니다. 모든 story가 한 노드를 가리키게 됩니다 |

참고: [addon-designs: story에 Figma 링크 달기](https://github.com/storybookjs/addon-designs).

**Incorrect 1 (meta 하나가 섹션 노드를 가리켜 모든 story가 같은 링크를 엽니다):**

```tsx
// src/component/ui/text-field/text-field.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";
import {fn} from "storybook/test";

import {TextField} from "@/component/ui/text-field/text-field";

const meta = {
	title: "component/ui/text-field",
	component: TextField,
	args: {label: "상품명", value: "무선 키보드", placeholder: "상품명을 입력하세요", onChange: fn()},
	parameters: {
		design: {type: "figma", url: "https://www.figma.com/design/Lb12Cd34Ef56Gh78Ij90Kl/admin-ds?node-id=12-2"},
	},
} satisfies Meta<typeof TextField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Filled: Story = {};

export const Placeholder: Story = {args: {value: ""}};
```

**Correct 1 (story마다 같은 상태의 variant 노드를 가리킵니다):**

```tsx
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

export const Filled: Story = {
	parameters: {
		design: {type: "figma", url: "https://www.figma.com/design/Lb12Cd34Ef56Gh78Ij90Kl/admin-ds?node-id=12-34"},
	},
};

export const Placeholder: Story = {
	args: {value: ""},
	parameters: {
		design: {type: "figma", url: "https://www.figma.com/design/Lb12Cd34Ef56Gh78Ij90Kl/admin-ds?node-id=12-35"},
	},
};
```

**Correct (Figma master가 없는 부품은 링크 없이 meta 위의 상자에 `@exception`을 적습니다):**

```tsx
// src/component/ui/search-input/search-input.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";
import {fn} from "storybook/test";

import {SearchInput} from "@/component/ui/search-input/search-input";

// -----------------------------------------------------------------------------------------------------------------------------------------
// SearchInput의 story 설정
//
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
```
