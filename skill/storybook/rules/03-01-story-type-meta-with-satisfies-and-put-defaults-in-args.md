---
layer: brief
---

# `satisfies Meta` 표기와 공통 기본값의 meta `args` 배치

meta는 `const meta = {…} satisfies Meta<typeof 부품>`, story는 `StoryObj<typeof meta>`로 쓰고 `const meta: Meta<…>`
표기는 쓰지 않습니다.
기본 프롭, 필수 프롭, 콜백의 `fn()`은 meta `args`에 두고 story `args`에는 다른 값만 둡니다.

`satisfies`로 쓴 meta는 넣은 `args`를 타입에 남겨 타입 검사가 story마다 빠진 필수 프롭을 알립니다.
`const meta: Meta<…>` 표기에서는 타입 검사가 빠진 필수 프롭을 알리지 않습니다.

| 위치 | 두는 값 |
| --- | --- |
| meta `args` | 첫 story가 그대로 렌더하는 기본 프롭 값, 필수 프롭, 콜백 프롭의 `fn()`을 둡니다. `fn()`은 호출을 Actions 패널에 남겨 `play`가 단언할 수 있게 합니다 |
| story `args` | meta 기본값과 다른 값만 둡니다 |

참고: [Storybook 문서: satisfies](https://storybook.js.org/docs/configure/integration/typescript#typescript-49-support),
[Storybook 문서: 부품 args](https://storybook.js.org/docs/writing-stories/args#component-args),
[Storybook 문서: fn 감시](https://storybook.js.org/docs/writing-tests/interaction-testing#spying-on-functions-with-fn).

**Incorrect 1 (meta에 타입을 붙여 쓰고 story마다 같은 프롭과 빈 콜백을 되풀이합니다):**

```tsx
// src/component/ui/text-field/text-field.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";

import {TextField} from "@/component/ui/text-field/text-field";

const meta: Meta<typeof TextField> = {
	title: "component/ui/text-field",
	component: TextField,
};

export default meta;

type Story = StoryObj<typeof meta>;

export const Filled: Story = {
	args: {label: "상품명", value: "무선 키보드", onChange: () => {}},
};

export const Placeholder: Story = {
	args: {label: "상품명", value: "", placeholder: "상품명을 입력하세요", onChange: () => {}},
};
```

**Correct 1 (`satisfies`로 쓴 meta에 기본값과 `fn()`을 두고 story에는 바꾼 값만 둡니다):**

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
```
