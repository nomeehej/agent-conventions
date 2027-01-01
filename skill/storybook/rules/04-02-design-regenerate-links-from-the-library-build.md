---
layer: brief
---

# story id와 노드 id 표를 이용한 design 링크 갱신

design 링크는 story id와 노드 id의 표(`.storybook/design-links.json`)를 고치고 도구로 story 파일에 쓰며,
파일의 URL을 손으로 고치지 않습니다.
export 이름이나 `title`을 바꾸면 story id가 바뀌므로 표의 키도 고치고 도구를 다시 돌립니다.
도구가 없으면 스크립트부터 만들고, Figma에서 지운 노드는 값을 `null`로 둡니다.

| 바뀐 대상 | 할 일 |
| --- | --- |
| 새 story | 표에 story id와 노드 id 행을 더하고 도구를 돌립니다 |
| publish로 바뀐 노드 | 표의 노드 id를 고치고 도구를 돌립니다 |
| story export 이름, `title` | story id가 바뀝니다. 표의 키를 고치고 도구를 돌립니다 |
| Figma에서 지운 노드 | 표의 값을 `null`로 두면 도구가 그 story의 링크를 지웁니다 |

참고: [Storybook 문서: story 고유 링크](https://storybook.js.org/docs/configure/user-interface/sidebar-and-urls).

**Incorrect (publish 뒤 바뀐 노드를 story 파일에서 손으로 고쳐 다른 story가 옛 노드에 남습니다):**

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

export const Placeholder: Story = {
	args: {value: ""},
	parameters: {
		design: {type: "figma", url: "https://www.figma.com/design/Lb12Cd34Ef56Gh78Ij90Kl/admin-ds?node-id=12-53"},
	},
};

export const PlaceholderError: Story = {
	args: {value: "", error: true, helperText: "상품명을 입력하세요"},
	parameters: {
		design: {type: "figma", url: "https://www.figma.com/design/Lb12Cd34Ef56Gh78Ij90Kl/admin-ds?node-id=12-52"},
	},
};
```

**Correct (표의 노드 id를 고치고 도구로 모든 story 파일에 다시 씁니다):**

```json
{
	"component-ui-text-field--filled": "12-34",
	"component-ui-text-field--placeholder": "12-53",
	"component-ui-text-field--error": "12-36",
	"component-ui-text-field--disabled": "12-37",
	"component-ui-text-field--placeholder-error": null
}
```

```text
$ npm run storybook:design-links
.storybook/design-links.json → src/component/**/*.stories.tsx
링크 갱신 1, 링크 삭제 1, 그대로 3, 표에 없는 story 0
```
