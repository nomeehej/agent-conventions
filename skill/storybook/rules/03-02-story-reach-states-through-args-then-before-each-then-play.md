---
layer: full
readWhen: 모달, portal, 직접 조회 부품의 상태를 만들 때
---

# story 상태를 만드는 `args`, `beforeEach`, `play` 선택 순서

상태는 프롭이면 `args`, 시간과 외부 store는 `beforeEach`(store는 정리 함수를 돌려줌),
조작 뒤에만 생기면 `play`로 만들고, 서버 데이터는 `args`로 넘깁니다.
네트워크 mock, `loaders`, 쿼리 상태가 만드는 로딩, 요청 실패 story는 두지 않되 프로젝트 계약이 직접 조회를 정한 부품만
story mock API를 씁니다.

이 차례로 보아 상태를 만들 수 있는 가장 가벼운 수단을 씁니다.
`ui`, `widget`은 화면이 조회한 서버 데이터를 프롭으로 받기 때문입니다.

## 판단 기준

| 만들 상태 | 수단 |
| --- | --- |
| 프롭 값(입력값, 오류 표시, 비활성, 서버 데이터, 빈 배열) | `args`로 넘깁니다 |
| `NiceModal.create`로 만든 모달의 열린 상태 | `args`에 `id`와 `defaultVisible: true`를 둡니다. 단언은 `screen`으로 찾습니다. 본문이 body로 포털되기 때문입니다 |
| 프롭 밖 값(오늘 날짜, 외부 store) | `beforeEach`에서 값을 정하고 외부 store는 `beforeEach`가 돌려주는 정리 함수로 되돌립니다. `loaders`는 쓰지 않습니다. 모듈 대체 등록은 preview의 `sb.mock`이 맡습니다 |
| 클릭, 입력 뒤에만 생기는 상태(열린 달력, 입력 뒤 오류) | `play`로 조작합니다. body로 포털되는 내용은 `canvas`가 아니라 `screen`으로 찾습니다 |
| 쿼리 상태가 만드는 모습(로딩 대체 화면, 요청 실패 화면, 재시도). 부품이 데이터를 프롭으로 받음 | story로 만들지 않습니다. 화면 integration이 맡습니다 |
| 쿼리 상태가 만드는 모습(로딩 대체 화면, 요청 실패 화면, 재시도). 프로젝트 계약에 따라 부품이 직접 조회함 | `beforeEach`에서 story mock API의 응답을 덮어 만듭니다 |

## 부품이 서버를 직접 조회하는 프로젝트

부품이 서버를 직접 조회하는 구조는 프로젝트 계약이 정합니다.
계약에 적을 항목은 testing 1.6이 정합니다.
계약이 없으면 react 1.1의 기본을 따릅니다.
부품이 직접 조회하는 프로젝트의 story mock API는 아래 셋을 지킵니다.

| 조건 | 이유 |
| --- | --- |
| 브라우저 테스트와 같은 공유 handler 목록으로 답합니다 | 실행 환경마다 정상 응답이 달라지지 않습니다(testing 6.5) |
| 어느 handler도 답하지 않은 요청은 story 테스트를 실패시킵니다 | 빠진 mock이 숨지 않습니다(testing 6.2) |
| story가 덮은 handler는 story마다 초기화합니다 | story가 렌더만으로 재현됩니다 |

story는 정상 응답을 적지 않고 공유 handler에 맡깁니다.
대기, 빈 결과, 실패처럼 그 story의 상태만 `beforeEach`에서 덮습니다.
story로 확인한 상태는 화면 integration에서 다시 보지 않습니다.
그 상태가 부품 하나로 닫히기 때문입니다.
층을 나누는 기준은 testing 1.2가 정합니다.

## 유의 사항

- `play`가 길면 `step`으로 구간에 이름을 붙일 수 있습니다.
- `mount`는 렌더 전에 준비를 끝내야 하는 부품에만 씁니다. 이때만 첫 매개변수를 구조분해로 받습니다.

참고: [Storybook 문서: screen](https://storybook.js.org/docs/writing-stories/play-function#working-with-the-canvas),
[Storybook 문서: beforeEach](https://storybook.js.org/docs/writing-tests/interaction-testing),
[Storybook 문서: mock 모듈](https://storybook.js.org/docs/writing-stories/mocking-data-and-modules/mocking-modules).

**Incorrect 1 (프롭으로 넣을 수 있는 날짜를 달력 조작으로 채웁니다):**

```tsx
// src/component/ui/date-picker/date-picker.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";
import {fn, screen} from "storybook/test";

import {DatePicker} from "@/component/ui/date-picker/date-picker";

const meta = {
	title: "component/ui/date-picker",
	component: DatePicker,
	args: {label: "주문일", value: "", onChange: fn()},
} satisfies Meta<typeof DatePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Filled: Story = {
	play: async (context) => {
		await context.userEvent.click(context.canvas.getByRole("button", {name: "달력 열기"}));
		await context.userEvent.click(await screen.findByRole("gridcell", {name: "30"}));
	},
};
```

**Correct 1 (값이 있는 기본값을 `args`로 만듭니다):**

```tsx
// src/component/ui/date-picker/date-picker.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";
import {fn} from "storybook/test";

import {DatePicker} from "@/component/ui/date-picker/date-picker";

const meta = {
	title: "component/ui/date-picker",
	component: DatePicker,
	args: {label: "주문일", value: "2026-05-30", onChange: fn()},
} satisfies Meta<typeof DatePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Filled: Story = {};

export const Placeholder: Story = {args: {value: ""}};
```

**Incorrect 2 (부품이 프롭으로 받는 서버 데이터를 네트워크 mock으로 넣어 `widget`이 서버를 부르는 모습을 굳힙니다):**

```tsx
// src/component/widget/user-card/user-card.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";
import {HttpResponse, http} from "msw";
import {fn} from "storybook/test";

import {UserCard} from "@/component/widget/user-card/user-card";

const meta = {
	title: "component/widget/user-card",
	component: UserCard,
	args: {onSave: fn()},
	parameters: {
		msw: {
			handlers: [
				http.get("/api/users/me", () => {
					return HttpResponse.json({id: "user-1", name: "김상점", email: "owner@example.com", role: "admin"});
				}),
			],
		},
	},
} satisfies Meta<typeof UserCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Admin: Story = {};
```

**Correct 2 (화면이 넘길 서버 데이터를 `args`로 넘깁니다):**

```tsx
// src/component/widget/user-card/user-card.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";
import {fn} from "storybook/test";

import {UserCard} from "@/component/widget/user-card/user-card";

const meta = {
	title: "component/widget/user-card",
	component: UserCard,
	args: {
		user: {id: "user-1", name: "김상점", email: "owner@example.com", role: "admin", avatarUrl: "/avatar/user-1.png"},
		onSave: fn(),
	},
} satisfies Meta<typeof UserCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Admin: Story = {};
```

**Incorrect 3 (직접 조회하는 부품의 기본 story가 정상 응답 본문을 손으로 적습니다):**

```tsx
// src/component/widget/order-summary/order-summary.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";
import {HttpResponse, http} from "msw";
import {expect} from "storybook/test";

import {mockApi} from "@story/mock-api";

import {OrderSummary} from "@/component/widget/order-summary/order-summary";
import {getOrdersHandler} from "@/service/__kubb/msw/orders/get-orders-handler";

const meta = {
	title: "component/widget/order-summary",
	component: OrderSummary,
} satisfies Meta<typeof OrderSummary>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Loaded: Story = {
	parameters: {
		msw: {
			handlers: [
				http.get("*/api/orders", () => {
					return HttpResponse.json({items: [{id: "order-1", quantity: 1234}], total: 1});
				}),
			],
		},
	},
};

export const Failed: Story = {
	beforeEach: () => {
		mockApi.use(getOrdersHandler(() => HttpResponse.error()));
	},
	play: async (context) => {
		await expect(await context.canvas.findByRole("alert")).toHaveTextContent("주문을 불러오지 못했습니다");
	},
};
```

**Correct 3 (정상 응답은 공유 handler에 맡기고 실패 상태만 `beforeEach`에서 덮습니다):**

```tsx
// src/component/widget/order-summary/order-summary.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";
import {HttpResponse} from "msw";
import {expect} from "storybook/test";

import {mockApi} from "@story/mock-api";

import {OrderSummary} from "@/component/widget/order-summary/order-summary";
import {getOrdersHandler} from "@/service/__kubb/msw/orders/get-orders-handler";

const meta = {
	title: "component/widget/order-summary",
	component: OrderSummary,
} satisfies Meta<typeof OrderSummary>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Loaded: Story = {};

export const Failed: Story = {
	beforeEach: () => {
		mockApi.use(getOrdersHandler(() => HttpResponse.error()));
	},
	play: async (context) => {
		await expect(await context.canvas.findByRole("alert")).toHaveTextContent("주문을 불러오지 못했습니다");
	},
};
```

**Correct (오늘 날짜는 `beforeEach`에서 정하고 열린 달력만 `play`로 열어 `screen`으로 확인합니다):**

```tsx
// src/component/ui/date-picker/date-picker.stories.tsx
import type {Meta, StoryObj} from "@storybook/react-vite";
import {expect, fn, mocked, screen, waitFor} from "storybook/test";

import {DatePicker} from "@/component/ui/date-picker/date-picker";
import {getToday} from "@/util/date/get-today";

const meta = {
	title: "component/ui/date-picker",
	component: DatePicker,
	args: {label: "주문일", value: "2026-05-30", onChange: fn()},
	beforeEach: () => {
		mocked(getToday).mockReturnValue("2026-05-30");
	},
} satisfies Meta<typeof DatePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Filled: Story = {};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 달력이 열린 상태의 story
//
// @caution  달력은 body에 렌더링되므로, canvas가 아니라 screen에서 찾습니다.
// @caution  MUI의 전환 효과가 끝난 후에 표시되므로, 달력이 표시될 때까지 기다립니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const Open: Story = {
	play: async (context) => {
		await context.userEvent.click(context.canvas.getByRole("button", {name: "달력 열기"}));

		await waitFor(() => expect(screen.getByRole("dialog")).toBeVisible());
	},
};
```
