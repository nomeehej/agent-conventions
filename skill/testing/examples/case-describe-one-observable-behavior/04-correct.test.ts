// src/util/number/format-quantity.test.ts
import { expect, test } from "vitest";

import { formatQuantity } from "@/util/number/format-quantity";

// [!code ++]
test("수량이 없으면 빈 값 표시를 반환합니다", () => {
	const label = formatQuantity(null);

	expect(label).toBe("-");
});

// [!code ++]
test("수량이 있으면 천 단위 구분과 소수 두 자리로 표시합니다", () => {
	const label = formatQuantity(1234);

	expect(label).toBe("1,234.00");
});
