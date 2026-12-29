// src/component/widget/order-summary/order-summary.stories.tsx
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, spyOn } from "storybook/test";

import { mockApi } from "@story/mock-api";

import { OrderSummary } from "@/component/widget/order-summary/order-summary";
import { createGetOrdersStatus200 } from "@/service/__kubb/mock/orders/get-orders";
import { getOrdersHandler } from "@/service/__kubb/msw/orders/get-orders-handler";
import { mockOrders } from "@/service/mock/mock-orders";

const meta = {
	title: "component/widget/order-summary",
	component: OrderSummary,
} satisfies Meta<typeof OrderSummary>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 5분 전에 갱신된 주문의 story
//
// @constraint  TanStack Query의 응답 시각은 Date.now()로 기록되므로, Date.now()의 값을 고정합니다.
// @caution     모의 함수의 이름을 비우지 않으면, Storybook의 action 기록에서 Date.now()가 다시 호출됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const FiveMinutesOld: Story = {
	beforeEach: () => {
		// [!code ++]
		spyOn(Date, "now").mockReturnValue(new Date("2026-03-01T09:05:00+09:00").getTime()).mockName("");

		mockApi.use(getOrdersHandler(createGetOrdersStatus200({ ...mockOrders(), updatedAt: "2026-03-01T09:00:00+09:00" })));
	},
	play: async (context) => {
		await expect(await context.canvas.findByText("5분 전 기준")).toBeVisible();
	},
};
