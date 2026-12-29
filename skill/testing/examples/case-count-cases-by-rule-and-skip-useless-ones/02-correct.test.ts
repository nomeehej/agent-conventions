// src/util/order/format-order-count.test.ts
import { expect, test } from "vitest";

import { formatOrderCount } from "@/util/order/format-order-count";

// [!code ++]
test.each([
	{ count: 0, expected: "주문 없음" },
	{ count: 1, expected: "주문 1건" },
	{ count: 999, expected: "주문 999건" },
	{ count: 1000, expected: "주문 999건 이상" },
])("주문 $count건은 '$expected'로 표시합니다", (input) => {
	const label = formatOrderCount(input.count);

	expect(label).toBe(input.expected);
});
