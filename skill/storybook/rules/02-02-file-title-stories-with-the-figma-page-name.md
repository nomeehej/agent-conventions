---
layer: full
readWhen: 부품 폴더, `title`, Figma 페이지 이름을 바꿀 때
---

# Figma 부품 페이지 이름을 따르는 story `title`

`title`은 `component/<레이어>/<부품>`을 직접 적고 끝 마디는 부품 폴더 이름이자 Figma `❖` 페이지 이름입니다.
Figma에서 다른 master에 합쳐진 부품도 자기 폴더 이름을 쓰고, 링크는 그 master의 variant 노드에 잇습니다.

`title`을 생략하면 파일 경로에서 지은 이름이 `stories` 설정에 따라 달라지기 때문입니다.
합쳐진 부품은 자기 페이지가 없고, 그 story의 design 링크는 합쳐진 master의 variant 노드에 잇습니다.

| 바꾼 이름 | 함께 할 일 |
| --- | --- |
| 부품 폴더 이름 | `title` 끝 마디와 Figma 부품 페이지 이름을 같은 이름으로 바꿉니다 |
| `title` | story id와 URL이 바뀝니다. 4.2대로 링크 표를 고치고 다시 씁니다 |

참고: [Storybook 문서: 이름과 묶음](https://storybook.js.org/docs/writing-stories/naming-components-and-hierarchy),
[Storybook 문서: story 고유 링크](https://storybook.js.org/docs/configure/user-interface/sidebar-and-urls).

**Incorrect 1 (Figma와 코드에 없는 묶음과 PascalCase 이름을 지어 냅니다):**

```tsx
// src/component/ui/text-field/text-field.stories.tsx
import type {Meta} from "@storybook/react-vite";
import {fn} from "storybook/test";

import {TextField} from "@/component/ui/text-field/text-field";

const meta = {
	title: "Components/Inputs/TextField",
	component: TextField,
	args: {label: "상품명", value: "무선 키보드", onChange: fn()},
} satisfies Meta<typeof TextField>;

export default meta;
```

**Correct 1 (코드 경로이자 Figma 부품 페이지 이름을 그대로 씁니다):**

```tsx
// src/component/ui/text-field/text-field.stories.tsx
import type {Meta} from "@storybook/react-vite";
import {fn} from "storybook/test";

import {TextField} from "@/component/ui/text-field/text-field";

const meta = {
	title: "component/ui/text-field",
	component: TextField,
	args: {label: "상품명", value: "무선 키보드", onChange: fn()},
} satisfies Meta<typeof TextField>;

export default meta;
```
