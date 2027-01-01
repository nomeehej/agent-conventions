---
layer: full
readWhen: story가 현재 시각을 읽을 때
---

# story가 읽는 현재 시각의 고정과 복구

현재 시각을 읽는 story는 `beforeEach`에서 시각을 정하고 `vi`의 가짜 시간은 쓰지 않습니다.
제품 코드의 시각은 preview의 `sb.mock`으로 시각 모듈을 대체해 preview에서 `mockReset`하고,
라이브러리의 `Date.now()`만 `spyOn(…).mockName("")`으로 고정합니다.

정하는 방법은 누가 시각을 읽는지에 따라 다릅니다.
날짜를 `args`로만 넘기는 story에는 적용하지 않습니다.

## 판단 기준

| 시각을 읽는 코드 | 방법 | 되돌리는 곳 |
| --- | --- | --- |
| 제품 코드 | 시각을 돌려주는 모듈을 `.storybook/preview`에서 `sb.mock`으로 등록하고 story의 `beforeEach`에서 값을 정합니다 | preview의 `beforeEach`에서 `mockReset`을 부릅니다 |
| 라이브러리가 부르는 `Date.now()` | story의 `beforeEach`에서 `storybook/test`의 `spyOn`으로 고정하고 `mockName("")`으로 이름을 비웁니다 | Storybook이 다음 story를 시작할 때 되돌립니다. 정리 함수를 더하지 않습니다 |

제품 코드가 직접 읽는 시각에는 `spyOn`을 쓰지 않습니다.
story 테스트는 Vitest에서 실행되지만 `vi`의 가짜 시간은 쓰지 않습니다.
Storybook 화면에는 Vitest가 없어 story가 렌더되지 않기 때문입니다.
모듈을 등록하는 방법은 1.3이 정합니다.

## 이름을 비우는 이유

Storybook은 이름이 있는 spy의 호출을 action으로 기록하고, 그 기록이 `Date.now()`를 읽습니다.
이름이 있으면 spy와 기록이 서로를 끝없이 불러 story가 멈춥니다.

## mock의 복구

Storybook이 story를 시작할 때 되돌리는 대상은 `storybook/test`의 `fn()` mock과 `spyOn`의 spy입니다.
모듈 mock은 호출 기록만 지우고 story가 정한 값은 남깁니다.
그래서 모듈 mock의 값만 preview에서 되돌립니다.
story마다 mock을 되돌리는 `afterEach`는 더하지 않습니다.

참고: [Storybook 문서: 모듈
mock](https://storybook.js.org/docs/writing-stories/mocking-data-and-modules/mocking-modules),
[Storybook 소스: spy 복구](https://github.com/storybookjs/storybook/blob/next/code/core/src/test/spy.ts),
[Storybook 이슈: `Date.now` spy의 재귀](https://github.com/storybookjs/storybook/issues/38135).

**Incorrect 1 (실행하는 날의 날짜를 기대값에서도 읽습니다):**

```tsx
// src/component/ui/date-picker/date-picker.stories.tsx
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";

import { DatePicker } from "@/component/ui/date-picker/date-picker";
import { getToday } from "@/util/date/get-today";

const meta = {
	title: "component/ui/date-picker",
	component: DatePicker,
	args: { label: "시작일", value: "", onChange: fn() },
} satisfies Meta<typeof DatePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PickToday: Story = {
	play: async (context) => {
		await context.userEvent.click(context.canvas.getByRole("button", { name: "오늘" }));

		await expect(context.args.onChange).toHaveBeenCalledWith(getToday());
	},
};
```

**Correct 1 (preview가 오늘 날짜 모듈을 등록하고 되돌리며 story가 값을 정합니다):**

```tsx
// .storybook/preview.tsx
import type { Preview } from "@storybook/react-vite";
import { mocked, sb } from "storybook/test";

import { getToday } from "@/util/date/get-today";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 오늘 날짜의 모의 함수
//
// @constraint  값은 story의 beforeEach에서 지정하며, 지정하지 않은 경우 원래의 함수가 실행됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
sb.mock("../src/util/date/get-today.ts", { spy: true });

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모든 story의 공통 설정
//
// beforeEach  story에서 지정한 값을 초기화합니다. Storybook의 자동 초기화에는 호출 기록만 포함됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const preview: Preview = {
	beforeEach: () => {
		mocked(getToday).mockReset();
	},
};

export default preview;
```
```tsx
// src/component/ui/date-picker/date-picker.stories.tsx
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, mocked } from "storybook/test";

import { DatePicker } from "@/component/ui/date-picker/date-picker";
import { getToday } from "@/util/date/get-today";

const meta = {
	title: "component/ui/date-picker",
	component: DatePicker,
	args: { label: "시작일", value: "", onChange: fn() },
} satisfies Meta<typeof DatePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PickToday: Story = {
	beforeEach: () => {
		mocked(getToday).mockReturnValue("2026-03-01");
	},
	play: async (context) => {
		await context.userEvent.click(context.canvas.getByRole("button", { name: "오늘" }));

		await expect(context.args.onChange).toHaveBeenCalledWith("2026-03-01");
	},
};
```

**Correct (라이브러리가 `Date.now()`로 읽는 시각을 story의 `beforeEach`가 고정합니다):**

```tsx
// src/component/widget/order-summary/order-summary.stories.tsx
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, spyOn } from "storybook/test";

import { mockApi } from "@story/mock-api";

import { OrderSummary } from "@/component/widget/order-summary/order-summary";
import { createGetOrdersStatus200 } from "@/service/__kubb/mock/orders/get-orders";
import { getOrdersHandler } from "@/service/__kubb/msw/orders/get-orders-handler";
import { makeOrders } from "@/service/mock/make-orders";

const meta = {
	title: "component/widget/order-summary",
	component: OrderSummary,
} satisfies Meta<typeof OrderSummary>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 5분 전에 갱신된 주문의 story
//
// @constraint  TanStack Query의 응답 시각은 Date.now()로 기록되므로, Date.now()의 값을 고정합니다.
// @caution     모의 함수의 이름을 비우지 않으면, Storybook의 action 기록에서 Date.now()가 다시 호출됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const FiveMinutesOld: Story = {
	beforeEach: () => {
		spyOn(Date, "now").mockReturnValue(new Date("2026-03-01T09:05:00+09:00").getTime()).mockName("");

		mockApi.use(getOrdersHandler(createGetOrdersStatus200({ ...makeOrders(), updatedAt: "2026-03-01T09:00:00+09:00" })));
	},
	play: async (context) => {
		await expect(await context.canvas.findByText("5분 전 기준")).toBeVisible();
	},
};
```
