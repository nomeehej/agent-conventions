---
layer: brief
---

# 실제 부모 CSS 값을 옮긴 부모 폭과 문맥 재현

부모의 폭, 여백, 배경에 따라 모양이 바뀌는 부품은 데코레이터로 부모 상자를 재현하고,
클래스는 preview가 가져오는 `.storybook/story-context.css`에 둡니다.
값은 실제 부모 CSS에서 옮겨 출처를 적고 화면에 없는 값은 지어내지 않습니다.

파일 상자의 이름 줄에 출처 파일과 클래스, 계산을 적습니다.
데코레이터의 `div`는 css 3.5의 대상인 래퍼가 아닙니다.
화면의 부모 요소를 대신하기 때문입니다.

참고: [Storybook 문서: 데코레이터](https://storybook.js.org/docs/writing-stories/decorators).

**Incorrect 1 (화면에 없는 폭을 지어 내 부모 문맥으로 씁니다):**

```tsx
// src/component/ui/text-field/text-field.stories.tsx
import type {Meta} from "@storybook/react-vite";
import {clsx} from "clsx";
import {fn} from "storybook/test";

import {TextField} from "@/component/ui/text-field/text-field";

const meta = {
	title: "component/ui/text-field",
	component: TextField,
	args: {label: "상품명", value: "무선 키보드", onChange: fn()},
	decorators: [
		(Story) => (
			<div className={clsx("storyContext__narrow")}>
				<Story />
			</div>
		),
	],
} satisfies Meta<typeof TextField>;

export default meta;
```

```css
/* .storybook/story-context.css */

.storyContext__narrow {
	width: 300px;
}
```

**Correct 1 (실제 부모 CSS의 폭을 출처와 함께 옮깁니다):**

```tsx
// src/component/ui/text-field/text-field.stories.tsx
import type {Meta} from "@storybook/react-vite";
import {clsx} from "clsx";
import {fn} from "storybook/test";

import {TextField} from "@/component/ui/text-field/text-field";

const meta = {
	title: "component/ui/text-field",
	component: TextField,
	args: {label: "상품명", value: "무선 키보드", onChange: fn()},
	decorators: [
		(Story) => (
			<div className={clsx("storyContext__productFilterKeyword")}>
				<Story />
			</div>
		),
	],
} satisfies Meta<typeof TextField>;

export default meta;
```

```css
/* .storybook/story-context.css */

/* -------------------------------------------------------------------------------------------------------------------------------------- */
/* story에서 재현하는 부모 영역의 스타일                                                                                                  */
/*                                                                                                                                        */
/* storyContext__productFilterKeyword  product-filter.css의 productFilter__keyword와 같은 폭이며, 320px에서 여백 40px을 뺀 값입니다.      */
/* -------------------------------------------------------------------------------------------------------------------------------------- */
.storyContext__productFilterKeyword {
	width: 280px;
}
```
