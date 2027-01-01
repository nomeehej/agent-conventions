---
layer: full
readWhen: 조합 story를 더하거나 story를 줄일 때
---

# Figma 속성 값마다 story 하나 작성

Figma 속성 값과 `examples` 칸마다 story를 하나 두되 값의 조합은 화면이 쓰거나 배치가 달라지는 것만 둡니다.
CSS 의사 클래스로 그리는 Hover, Focus, Pressed와 코드가 아직 받지 않는 값에는 story를 두지 않습니다.

속성 값 story는 meta 기본값에서 그 값만 바꿉니다.
클릭이나 입력 뒤의 상태를 `play`로 만든 story는 이 수에 넣지 않습니다.
값마다 두는 story는 값을 보여 주는 자료이므로 글만 달라도 둡니다.
테스트 사례를 줄이는 기준(testing 2.5)은 단언이 있는 story에만 씁니다.

| Figma | story |
| --- | --- |
| 코드가 받는 속성 값 | 그 값만 바꾼 story를 하나 둡니다 |
| 값 둘을 합친 variant | 화면이 쓰거나 값이 겹쳐 배치가 달라지는 조합만 story 하나를 둡니다. story는 합친 variant 노드에 잇습니다 |
| `examples` 칸 | 칸 이름과 같은 story를 하나 둡니다. variant 하나로 보여 줄 수 없는 모습(열린 달력, 부품을 조합한 모습)이기 때문입니다 |
| 코드가 아직 받지 않는 값(variant 설명의 `코드에 없는 제안`, 코드에 없는 크기) | 코드가 그 값을 받게 될 때 story를 더합니다 |
| 코드가 CSS 의사 클래스로 그리는 상태(Hover, Focus, Pressed) | story를 두지 않습니다. 프롭이 없어 story로 만들 값이 없습니다. 이 상태를 다른 층에서 검증하려면 testing 2.4로 가릅니다. 스타일에 적힌 값을 다시 적는 사례면 쓰지 않습니다. 포커스 이동 같은 동작은 `play`로 봅니다 |

**Incorrect 1 (Value와 State의 모든 조합을 story로 늘어놓습니다):**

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

export const FilledDefault: Story = {};

export const FilledError: Story = {args: {error: true, helperText: "상품명을 입력하세요"}};

export const FilledDisabled: Story = {args: {disabled: true}};

export const PlaceholderDefault: Story = {args: {value: ""}};

export const PlaceholderError: Story = {args: {value: "", error: true, helperText: "상품명을 입력하세요"}};

export const PlaceholderDisabled: Story = {args: {value: "", disabled: true}};
```

**Correct 1 (값마다 story 하나와 화면이 쓰는 조합 하나만 둡니다):**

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

export const Disabled: Story = {args: {disabled: true}};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 화면에서 사용하는 조합
//
// PlaceholderError  상품 등록 양식에서 사용하는 조합입니다. Figma의 Value=Placeholder와 State=Error에 해당합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const PlaceholderError: Story = {args: {value: "", error: true, helperText: "상품명을 입력하세요"}};
```
