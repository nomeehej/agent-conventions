// src/util/date/is-month.test.ts
import { expect, test } from "vitest";

import { isMonth } from "@/util/date/is-month";

// [!code ++]
test.each([
	{ text: "2026-01", valid: true },
	{ text: "2026-12", valid: true },
	{ text: "2026-00", valid: false },
	{ text: "2026-13", valid: false },
	{ text: "202605", valid: false },
	{ text: "", valid: false },
])("달 '$text'의 판정은 $valid입니다", (input) => {
	expect(isMonth(input.text)).toBe(input.valid);
});
