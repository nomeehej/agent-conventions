---
layer: brief
---

# `play`가 만든 상태를 같은 `play`에서 단언

`play`가 만든 상태는 같은 `play`의 끝에서 단언하고 `Given`, `When`, `Then`은 쓰지 않습니다.
portal 요소는 `screen.findByRole`, callback은 `fn()`의 `toHaveBeenCalledWith`,
전환 효과가 있는 요소는 `waitFor` 안의 `toBeVisible`로 봅니다.

단언 없는 `play`는 상태를 재현할 뿐이라 상호작용이 깨져도 통과합니다.
기대값은 부품 spec과 Figma가 정한 계약에서 가져옵니다.

| 단언할 대상 | 수단 |
| --- | --- |
| 부품 안의 모양과 상태 | `canvas`의 `getByRole`, `getByLabelText` |
| 팝업, dialog처럼 portal로 나간 요소 | `screen`의 `findByRole` |
| callback 호출과 인자 | meta `args`의 `fn()`과 `toHaveBeenCalledWith` |
| 전환 효과가 있는 요소가 보임 | `waitFor` 안의 `toBeVisible`. `findBy`가 풀린 순간에는 opacity가 0이라 `toBeVisible`이 실패합니다 |

- `play`에는 `Given`, `When`, `Then`을 쓰지 않습니다.
- 조작 뒤의 단언에 공통인 기준은 testing 9.1이 정합니다.

참고: [Storybook 문서: Interaction tests](https://storybook.js.org/docs/writing-tests/interaction-testing),
[Storybook 문서: Play function](https://storybook.js.org/docs/writing-stories/play-function).

**Incorrect 1 (날짜를 선택하고도 callback이 호출됐는지 단언하지 않습니다):**

```tsx
// src/component/ui/date-picker/date-picker.stories.tsx
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn, screen } from "storybook/test";

import { DatePicker } from "@/component/ui/date-picker/date-picker";

const meta = {
	title: "component/ui/date-picker",
	component: DatePicker,
	args: { label: "시작일", value: "", onChange: fn() },
} satisfies Meta<typeof DatePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PickDay: Story = {
	args: { value: "2026-05-01" },
	play: async (context) => {
		await context.userEvent.click(context.canvas.getByRole("button", { name: "달력 열기" }));
		await context.userEvent.click(await screen.findByRole("gridcell", { name: "30" }));
	},
};
```

**Correct 1 (선택한 날짜가 callback에 전달됐는지 단언합니다):**

```tsx
// src/component/ui/date-picker/date-picker.stories.tsx
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen } from "storybook/test";

import { DatePicker } from "@/component/ui/date-picker/date-picker";

const meta = {
	title: "component/ui/date-picker",
	component: DatePicker,
	args: { label: "시작일", value: "", onChange: fn() },
} satisfies Meta<typeof DatePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PickDay: Story = {
	args: { value: "2026-05-01" },
	play: async (context) => {
		await context.userEvent.click(context.canvas.getByRole("button", { name: "달력 열기" }));
		await context.userEvent.click(await screen.findByRole("gridcell", { name: "30" }));

		await expect(context.args.onChange).toHaveBeenCalledWith("2026-05-30");
	},
};
```

**Incorrect 2 (전환 중인 달력이 바로 보인다고 단언합니다):**

```tsx
// src/component/ui/date-picker/date-picker.stories.tsx
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen } from "storybook/test";

import { DatePicker } from "@/component/ui/date-picker/date-picker";

const meta = {
	title: "component/ui/date-picker",
	component: DatePicker,
	args: { label: "시작일", value: "", onChange: fn() },
} satisfies Meta<typeof DatePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Open: Story = {
	play: async (context) => {
		await context.userEvent.click(context.canvas.getByRole("button", { name: "달력 열기" }));

		await expect(await screen.findByRole("grid")).toBeVisible();
	},
};
```

**Correct 2 (보일 때까지 `waitFor` 안에서 단언합니다):**

```tsx
// src/component/ui/date-picker/date-picker.stories.tsx
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { DatePicker } from "@/component/ui/date-picker/date-picker";

const meta = {
	title: "component/ui/date-picker",
	component: DatePicker,
	args: { label: "시작일", value: "", onChange: fn() },
} satisfies Meta<typeof DatePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 달력이 열린 상태의 story
//
// @caution  전환 효과가 끝나기 전에는 opacity가 0이므로, 달력이 표시될 때까지 기다립니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const Open: Story = {
	play: async (context) => {
		await context.userEvent.click(context.canvas.getByRole("button", { name: "달력 열기" }));
		const grid = await screen.findByRole("grid");

		await waitFor(() => expect(grid).toBeVisible());
	},
};
```
