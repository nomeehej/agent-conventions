// src/page/orders/_function/build-order-row.test.ts
import { expect, test } from "vitest";

import type { OrderDto } from "@/service/orders";

import { buildOrderRow } from "@/page/orders/_function/build-order-row";

test("수량을 행에 표시합니다", () => {
	// [!code ++]
	const order = { id: "order-1", quantity: 2, status: "open" } satisfies OrderDto;

	const row = buildOrderRow(order);

	expect(row.quantityLabel).toBe("2.00");
});
