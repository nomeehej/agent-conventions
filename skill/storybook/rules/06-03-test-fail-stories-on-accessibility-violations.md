---
layer: full
readWhen: 기존 프로젝트에 검사를 켜거나 예외를 둘 때
---

# 접근성 위반을 story 테스트 실패로 처리

preview의 `parameters.a11y.test`는 `"error"`이고, `"off"`와 규칙이나 요소를 빼는 설정은 쓰지 않습니다.
당장 못 고치는 story만 `"todo"`와 이유를 두고, 위반은 story가 아니라 부품이나 토큰에서 고칩니다.

`addon-a11y`와 Vitest addon을 함께 쓰면 story마다 axe로 접근성을 검사합니다.
설정은 `.storybook/preview`에 한 번 두고 story마다 반복하지 않습니다.

## 설정 값

| 설정 | 동작과 사용 여부 |
| --- | --- |
| `parameters.a11y.test`의 `"error"` | 위반을 테스트 실패로 올립니다 |
| `parameters.a11y.test`의 `"todo"` | 위반을 Storybook 화면에 경고로만 남깁니다 |
| `parameters.a11y.test`의 `"off"` | 쓰지 않습니다. 검사를 끄기 때문입니다 |
| 규칙을 끄는 `parameters.a11y.config`, 요소를 빼는 `parameters.a11y.context` | `"off"`처럼 쓰지 않습니다 |

## 판단 기준

| 상황 | 설정 |
| --- | --- |
| 새 프로젝트 | 첫 story부터 preview에 `"error"`를 둡니다 |
| 기존 프로젝트 | preview에 `"todo"`로 켜서 위반 목록을 보고 고친 뒤 `"error"`로 올립니다 |
| 당장 고칠 수 없는 위반 | 그 story의 `parameters.a11y.test`만 `"todo"`로 두고 이유 한 줄을 적습니다. 고치면 지웁니다 |

## 유의 사항

- 처음 켜면 이름 없는 MUI dialog, label 없는 checkbox, `4.5:1`에 못 미치는 글자색 같은 실제 결함이 한꺼번에 드러납니다.
- 위반은 story가 아니라 부품이나 토큰에서 고칩니다.
- 검사에 공통인 기준은 testing 9.2가 정합니다.

참고: [Storybook 문서: Accessibility tests](https://storybook.js.org/docs/writing-tests/accessibility-testing).

**Incorrect 1 (preview가 `"todo"`라 위반이 경고로만 남습니다):**

```tsx
// .storybook/preview.tsx
import type { Preview } from "@storybook/react-vite";

const preview = {
	parameters: {
		a11y: { test: "todo" },
	},
} satisfies Preview;

export default preview;
```

**Correct 1 (preview에서 `"error"`로 위반을 테스트 실패로 올립니다):**

```tsx
// .storybook/preview.tsx
import type { Preview } from "@storybook/react-vite";

const preview = {
	parameters: {
		a11y: { test: "error" },
	},
} satisfies Preview;

export default preview;
```

**Incorrect 2 (고치지 않고 story의 접근성 검사를 끕니다):**

```tsx
// src/component/ui/button/button.stories.tsx
import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "@/component/ui/button/button";

const meta = {
	title: "component/ui/button",
	component: Button,
	args: { children: "저장" },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Secondary: Story = {
	args: { variant: "secondary" },
	parameters: {
		a11y: { test: "off" },
	},
};
```

**Correct 2 (그 story만 `"todo"`로 두고 이유를 적습니다):**

```tsx
// src/component/ui/button/button.stories.tsx
import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "@/component/ui/button/button";

const meta = {
	title: "component/ui/button",
	component: Button,
	args: { children: "저장" },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 보조 버튼의 story
//
// @temporary  글자의 명도 대비가 4.4:1이므로, 토큰이 교체될 때까지 접근성 위반을 경고로 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const Secondary: Story = {
	args: { variant: "secondary" },
	parameters: {
		a11y: { test: "todo" },
	},
};
```
