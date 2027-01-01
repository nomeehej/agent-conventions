---
layer: full
readWhen: 앱 provider에 라우터, query client, 오류 경계가 있거나 story용 provider를 만들 때
---

# 앱 provider를 preview 데코레이터 하나에 배치

preview 데코레이터 하나가 앱의 `AppProviders`로 모든 story를 감싸고 앱 진입점의 전역 CSS, 글꼴을 가져오며,
story와 meta는 provider를 다시 감싸지 않습니다.
`parameters.layout`은 `centered`이고 부모 폭을 채우는 부품은 `padded`, 창 가장자리에 붙는 부품(모달, 옆 패널,
상단 바)은 `fullscreen`입니다.

전역 CSS와 글꼴도 앱 진입점이 가져오는 파일을 preview에서 한 번 가져옵니다.
부모 폭과 문맥을 재현하는 데코레이터는 3.4가 정합니다.

## 구성

| 설정 | 값 |
| --- | --- |
| 데코레이터 | `AppProviders` 하나. story만 쓰는 테마를 따로 만들지 않습니다 |
| 전역 CSS, 글꼴 | 앱 진입점이 가져오는 파일과 같은 파일입니다 |
| `parameters.layout` | `centered`로 둡니다. meta에서 바꾸는 부품은 아래 판단 기준의 둘입니다 |

## 판단 기준

| 부품 | meta의 `parameters.layout` |
| --- | --- |
| 부모 폭을 채우는 부품 | `padded` |
| 창의 가장자리에 붙는 부품(모달, 옆 패널, 상단 바) | `fullscreen` |

## story용 provider

앱의 provider를 story에서 그대로 쓸 수 없으면 그 provider만 story용으로 바꿉니다.
바꾼 조합은 `.storybook/story-providers.tsx`의 `StoryProviders` 하나에 둡니다.
preview 데코레이터는 `AppProviders` 대신 `StoryProviders`로 감쌉니다.
바꾼 provider마다 이유를 `StoryProviders`의 상자에 `@exception`으로 적습니다.

| 앱의 provider가 하는 일 | story용 provider |
| --- | --- |
| 라우터가 모든 화면을 가져와서 서버를 읽는 코드가 story에 실립니다 | 빈 루트 라우트 하나와 메모리 history로 만든 라우터입니다 |
| query client가 실패한 읽기를 다시 시도해서 오류 상태가 늦게 그려집니다 | 다시 시도하지 않는 client입니다 |
| 전역 오류 경계가 story의 렌더 오류를 잡아 story 테스트에서 감춥니다 | 경계를 끈 라우터입니다 |

story용 provider는 story마다 새로 만듭니다.
그래서 한 story의 캐시와 주소가 다음 story에 남지 않습니다.
테마, 다국어처럼 모습을 정하는 provider는 앱의 provider를 그대로 씁니다.

참고: [Storybook 문서: 전역 데코레이터](https://storybook.js.org/docs/writing-stories/decorators#global-decorators),
[Storybook 문서: story 배치](https://storybook.js.org/docs/configure/story-layout).

**Incorrect 1 (story마다 provider 일부를 따로 감싸 앱과 다른 테마로 렌더합니다):**

```tsx
// src/component/ui/text-field/text-field.stories.tsx
import {ThemeProvider, createTheme} from "@mui/material";
import type {Meta} from "@storybook/react-vite";
import {fn} from "storybook/test";

import {TextField} from "@/component/ui/text-field/text-field";

const meta = {
	title: "component/ui/text-field",
	component: TextField,
	args: {label: "상품명", value: "무선 키보드", onChange: fn()},
	decorators: [
		(Story) => (
			<ThemeProvider theme={createTheme()}>
				<Story />
			</ThemeProvider>
		),
	],
} satisfies Meta<typeof TextField>;

export default meta;
```

**Correct 1 (preview 데코레이터 하나가 앱과 같은 provider와 전역 CSS로 모든 story를 감쌉니다):**

```tsx
// .storybook/preview.tsx
import type {Preview} from "@storybook/react-vite";

import {AppProviders} from "@/app-providers";

import "@/style/token.css";

const preview: Preview = {
	parameters: {layout: "centered"},
	decorators: [
		(Story) => (
			<AppProviders>
				<Story />
			</AppProviders>
		),
	],
};

export default preview;
```

**Correct (앱의 query client를 story에서 쓸 수 없어 `StoryProviders`가 story용 client로 바꿉니다):**

```tsx
// .storybook/story-providers.tsx
import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import {type ReactNode, useState} from "react";

export interface StoryProvidersProps {
	children: ReactNode;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// story의 공통 프로바이더
//
// @desc       story마다 새로운 QueryClient를 생성하여 하위 요소에 전달합니다.
// @exception  앱의 QueryClient는 조회를 두 번 재시도하여 오류 story가 늦게 표시되므로, 재시도하지 않도록 설정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const StoryProviders = (props: StoryProvidersProps) => {
	const [queryClient] = useState(() => new QueryClient({defaultOptions: {queries: {retry: false}}}));

	return <QueryClientProvider client={queryClient}>{props.children}</QueryClientProvider>;
};
```
