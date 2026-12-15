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

export const Default: Story = {
	parameters: {
		msw: {
			handlers: [
				// [!code error]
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
