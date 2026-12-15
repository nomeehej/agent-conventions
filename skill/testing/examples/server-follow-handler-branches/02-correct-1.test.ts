// src/util/order/is-valid-quantity.test.ts
import { expect, test } from "vitest";

import { isValidQuantity } from "@/util/order/is-valid-quantity";

// [!code ++]
test.each([
	{ quantity: 0, valid: false },
	{ quantity: 1, valid: true },
	{ quantity: 1.5, valid: false },
	{ quantity: 1000, valid: true },
	{ quantity: 1001, valid: false },
])("수량 $quantity의 판정은 $valid이다", (input) => {
	expect(isValidQuantity(input.quantity)).toBe(input.valid);
});
