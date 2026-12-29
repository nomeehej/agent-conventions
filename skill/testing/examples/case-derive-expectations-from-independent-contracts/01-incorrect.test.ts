// src/util/number/format-quantity.test.ts
import { expect, test } from "vitest";

import { formatQuantity } from "@/util/number/format-quantity";

test("수량을 표시합니다", () => {
	const label = formatQuantity(1234);

	// [!code error]
	expect(label).toBe(formatQuantity(1234));
});
