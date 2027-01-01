---
layer: full
readWhen: 첫 story에 붙일 값이 없거나 이름이 전역과 겹칠 때
---

# Figma 속성 값을 따르는 story export 이름

export 이름은 그 story의 Figma 속성 값을 PascalCase로 쓰고(`Placeholder`,
`PlaceholderError`) `examples` 칸은 칸 이름을 씁니다.
첫 story는 meta `args` 기본값 story이고 값이 없는 하나뿐인 story만 `Default`이며,
`name`으로 표시 이름을 바꾸지 않습니다.

export 이름은 story id와 story 테스트 이름이 됩니다.

## 판단 기준

첫 story는 meta `args`의 기본값으로 렌더하는 story입니다.
Figma 기본 variant는 코드 기본 프롭과 다를 수 있습니다.
set의 왼쪽 위 variant가 Figma 기본이기 때문입니다.

| story | export 이름 |
| --- | --- |
| 값 둘을 합친 story | Figma 속성 차례대로 값을 잇습니다(`PlaceholderError`) |
| Figma `examples` 칸의 모습 | 칸 이름을 그대로 씁니다 |
| 첫 story. 같은 축의 다른 story와 갈리는 값에 낱말이 있음 | 갈리는 값(`Filled`)으로 부릅니다 |
| 첫 story. 갈리는 값이 꺼진 boolean이거나 주지 않은 프롭이라 낱말이 없음 | 다른 story의 반대 낱말로 부릅니다. `Busy`의 첫 story는 `Idle`이고 `Long`의 첫 story는 `Short`입니다. 반대 낱말은 컴포넌트의 코드와 주석에 있는 낱말을 먼저 씁니다 |
| 속성 값도 `examples` 칸 이름도 없는 컴포넌트의 하나뿐인 story | 갈리는 값이 없어 `Default`로 부릅니다. 둘째 story를 더할 때 첫 story의 이름을 갈리는 값으로 바꿉니다 |

## 이름 교정

| 이름 | 처리 |
| --- | --- |
| Figma 값과 다른 낱말(`Default`, `Empty`, `WithError`) | Figma 값(`Filled`, `Placeholder`, `Error`)으로 바꿉니다 |
| story가 하나뿐인 컴포넌트의 `Default` | 둘째 story를 더하기 전까지 그대로 둡니다 |
| 값에 낱말이 없는 첫 story의 `Default`, `NotBusy` | 다른 story의 반대 낱말(`Idle`)로 바꿉니다 |
| `name`으로 바꾼 표시 이름 | 두지 않습니다. story id의 근거는 export 이름 하나입니다 |
| JavaScript 전역과 겹치는 값(`Error`) | 지역 이름만 바꾸고 `export {ErrorStory as Error}`로 내보냅니다 |

참고: [Storybook 문서: story 고유 링크](https://storybook.js.org/docs/configure/user-interface/sidebar-and-urls).

**Incorrect 1 (Figma에 없는 낱말로 기본 story와 상태 story를 부릅니다):**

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

export const Default: Story = {};

export const Empty: Story = {args: {value: ""}};

export const WithError: Story = {args: {error: true, helperText: "상품명을 입력하세요"}};
```

**Correct 1 (Figma 속성 값을 그대로 export 이름으로 씁니다):**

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

export const Filled: Story = {};

export const Placeholder: Story = {args: {value: ""}};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 오류 상태의 story
//
// ErrorStory  전역의 Error와 이름이 겹치지 않도록, 내보낼 때 Error로 이름을 변경합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const ErrorStory: Story = {args: {error: true, helperText: "상품명을 입력하세요"}};
export {ErrorStory as Error};
```

**Correct (속성 값이 없어 story가 하나뿐인 컴포넌트는 `Default`로 부릅니다):**

```tsx
// src/component/ui/divider/divider.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";

import {Divider} from "@/component/ui/divider/divider";

const meta = {
	title: "component/ui/divider",
	component: Divider,
} satisfies Meta<typeof Divider>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
```

**Correct (갈리는 값에 낱말이 없는 첫 story는 다른 story의 반대 낱말로 부릅니다):**

```tsx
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
export const Idle: Story = {};

export const Busy: Story = {args: {isBusy: true}};
```
