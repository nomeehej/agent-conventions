---
layer: brief
---

# 부품 폴더마다 story 파일 하나 배치

story 파일은 `ui`, `widget` 부품 폴더의 `<부품>.stories.tsx` 하나이며, 합성의 부품, 진입 파일이 아닌 컴포넌트,
`page`에는 두지 않습니다.
합성 컴포넌트의 meta `component`와 `Meta` 타입은 `Root`(`Panel.Root`)이고 Header, Body는 `args.children`으로 조립합니다.
여러 story 파일이 쓰는 도우미만 `.storybook/<도우미>.ts`에 두고 다른 story 파일의 도우미는 가져오지 않습니다.

| 대상 | 기준 |
| --- | --- |
| `ui`, `widget` 부품 | `src/component/<레이어>/<부품>/<부품>.stories.tsx` |
| 합성 컴포넌트의 부품(`profile-dialog-header.tsx`) | 따로 두지 않습니다. 바깥 부품의 story가 조립한 모습으로 렌더합니다 |
| 합성 컴포넌트의 meta | `component`와 `Meta` 타입은 묶음 객체가 아니라 `Root`(`Panel.Root`)입니다. Header, Body는 `args.children`으로 조립합니다 |
| 진입 파일이 아닌 컴포넌트(반복 행, 경계 아래 내용물) | 따로 두지 않습니다. 진입 파일의 story가 그 안에서 렌더합니다 |
| `page`와 화면 구역 | story를 두지 않습니다. 화면 integration과 앱 mock 모드가 맡습니다 |
| story 파일 하나만 쓰는 도우미(공통 `args`, 데코레이터, `play` 조각) | 그 story 파일 안에 둡니다 |
| 여러 story 파일이 함께 쓰는 도우미(`play` 조각, 단언, 데코레이터) | `.storybook/<도우미>.ts`. 도우미 하나를 파일 하나로 둡니다 |

다른 story 파일의 도우미를 가져오지 않습니다.

참고: [Storybook 문서: 이름과 묶음](https://storybook.js.org/docs/writing-stories/naming-components-and-hierarchy).

**Incorrect 1 (story를 모음 폴더에 두고 두 부품의 story를 한 파일에 담습니다):**

```text
src/
├── stories/
│   ├── text-field.stories.tsx
│   └── form-fields.stories.tsx          text-field, date-picker story를 한 파일에
└── component/ui/
    ├── text-field/
    │   └── text-field.tsx
    └── date-picker/
        └── date-picker.tsx
```

**Correct 1 (부품 폴더마다 story 파일 하나를 부품 옆에 둡니다):**

```text
.storybook/
└── play-with-mouse.ts                   여러 story 파일이 쓰는 도우미
src/component/
├── ui/
│   ├── text-field/
│   │   ├── text-field.tsx
│   │   └── text-field.stories.tsx
│   └── date-picker/
│       ├── date-picker.tsx
│       └── date-picker.stories.tsx
└── widget/
    └── profile-dialog/
        ├── profile-dialog.tsx
        ├── profile-dialog-root.tsx
        ├── profile-dialog-header.tsx
        ├── profile-dialog-body.tsx
        └── profile-dialog.stories.tsx   Root, Header, Body를 조립한 모습만 렌더
```

**Correct (합성 컴포넌트는 묶음이 아니라 `Root`를 meta에 두고 Header, Body를 `children`으로 조립합니다):**

```tsx
// src/component/ui/panel/panel.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";
import {Fragment} from "react";

import {Panel} from "@/component/ui/panel/panel";

const meta = {
	title: "component/ui/panel",
	component: Panel.Root,
} satisfies Meta<typeof Panel.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 패널의 조립
//
// HeaderAndBody  Figma의 examples 영역에 있는 HeaderAndBody와 같은 구성입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const HeaderAndBody: Story = {
	args: {
		children: (
			<Fragment>
				<Panel.Header>주문 요약</Panel.Header>
				<Panel.Body>무선 키보드 외 2건</Panel.Body>
			</Fragment>
		),
	},
};
```
