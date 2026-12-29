// src/util/number/format-quantity.test.ts
import { expect, test } from "vitest";

import { formatQuantity } from "@/util/number/format-quantity";

test("0도 수량으로 처리합니다", () => {
	const label = formatQuantity(0);

	// [!code ++]
	expect(label).toBe("0.00");
});
