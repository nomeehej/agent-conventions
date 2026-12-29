// src/component/ui/date-picker/date-picker.browser.test.tsx
import { render } from "@testing-library/react";
import axe from "axe-core";
import { expect, test } from "vitest";

import { DatePicker } from "@/component/ui/date-picker/date-picker";

test("접근성 위반이 없습니다", async () => {
	const view = render(<DatePicker label="시작일" value="2026-05-01" />);

	const result = await axe.run(view.container);

	// [!code ++]
	expect(result.violations).toEqual([]);
});
