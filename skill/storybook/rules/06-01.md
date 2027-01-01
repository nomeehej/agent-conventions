---
layer: brief
---

# 모든 story의 테스트 실행과 `!test` 제외 기준

모든 story는 `vitest run --project storybook`의 테스트로 실행합니다.
테스트 브라우저에 없는 장치나 외부 시스템 때문에 실패하는 story에만 `tags: ["!test"]`와 이유를 두고(meta에는 달지 않음),
그 밖의 실패는 고칩니다.
부품 층의 러너는 이 addon이라고 프로젝트 계약에 적고, story가 확인하는 상태는 다른 러너로 다시 확인하지 않습니다.

`test` 태그가 기본으로 붙어 story마다 렌더 테스트가 되고 `play`가 있으면 렌더 뒤에 함께 실행됩니다.
project를 두는 자리는 1.3이 정합니다.

story를 테스트로 쓰는 프로젝트에서 부품 층의 러너는 이 addon입니다.
프로젝트 계약의 층 표에 그렇게 적습니다.
story가 확인하는 상태를 다른 러너로 다시 확인하지 않습니다(testing 1.5).

| 상황 | 처리 |
| --- | --- |
| 렌더와 `play`가 실패 없이 실행됨 | 태그를 달지 않습니다 |
| 테스트 브라우저에 없는 장치나 외부 시스템이 필요해 실패함 | 그 story에만 `tags: ["!test"]`와 이유 한 줄을 둡니다. meta에는 달지 않습니다 |
| 그 밖의 이유로 실패함 | story나 부품을 고칩니다. `!test`로 가리지 않습니다 |

보고에 적을 수는 7.1이 정합니다.

참고: [Storybook 문서: Vitest addon](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon).

**Incorrect 1 (달력을 여는 story를 이유 없이 테스트에서 뺍니다):**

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

export const Open: Story = {
	tags: ["!test"],
	play: async (context) => {
		await context.userEvent.click(context.canvas.getByRole("button", { name: "달력 열기" }));

		await waitFor(() => expect(screen.getByRole("grid")).toBeVisible());
	},
};
```

**Correct 1 (태그 없이 두어 렌더와 `play`가 테스트로 실행됩니다):**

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

export const Open: Story = {
	play: async (context) => {
		await context.userEvent.click(context.canvas.getByRole("button", { name: "달력 열기" }));

		await waitFor(() => expect(screen.getByRole("grid")).toBeVisible());
	},
};
```

**Correct (카메라가 필요한 story만 이유와 함께 뺍니다):**

```tsx
// src/component/widget/barcode-scanner/barcode-scanner.stories.tsx
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { BarcodeScanner } from "@/component/widget/barcode-scanner/barcode-scanner";

const meta = {
	title: "component/widget/barcode-scanner",
	component: BarcodeScanner,
	args: { onScan: fn() },
} satisfies Meta<typeof BarcodeScanner>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스캔 화면의 story
//
// @exception  테스트 브라우저에는 카메라가 없어 스캔 화면이 표시되지 않으므로, 테스트에서 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const Scanning: Story = {
	tags: ["!test"],
};
```
