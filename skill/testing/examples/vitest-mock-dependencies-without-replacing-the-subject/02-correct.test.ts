// src/page/orders/_function/build-order-row.test.ts
import { expect, test } from "vitest";

import { buildOrderRow } from "@/page/orders/_function/build-order-row";

test("수량을 표시용 행으로 변환합니다", () => {
	const row = buildOrderRow({ id: "order-1", quantity: 2, status: "open" });

	// [!code ++]
	expect(row).toStrictEqual({ id: "order-1", quantityLabel: "2.00" });
});
