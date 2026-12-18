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

// OrderSummary는 TanStack Query가 응답을 받은 시각 dataUpdatedAt과 목록의 updatedAt으로 지난 시간을 적는다.
export const FiveMinutesOld: Story = {
	beforeEach: () => {
		// TanStack Query는 응답을 받은 시각을 Date.now()로 읽는다.
		// [!code ++]
		const now = spyOn(Date, "now").mockReturnValue(new Date("2026-03-01T09:05:00+09:00").getTime());

		mockApi.use(getOrdersHandler(createGetOrdersStatus200({ ...mockOrders(), updatedAt: "2026-03-01T09:00:00+09:00" })));

		// story가 끝나면 Date.now를 복구한다.
		// [!code ++]
		return () => {
			now.mockRestore();
		};
	},
	play: async (context) => {
		await expect(await context.canvas.findByText("5분 전 기준")).toBeVisible();
	},
};
