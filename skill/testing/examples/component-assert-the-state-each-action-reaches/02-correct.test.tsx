// src/component/ui/date-picker/date-picker.browser.test.tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";

import { DatePicker } from "@/component/ui/date-picker/date-picker";

test("달력에서 날짜를 누르면 그 날짜를 알립니다", async () => {
	const user = userEvent.setup();
	const handleDatePickerChange = vi.fn();
	render(<DatePicker label="시작일" value="2026-05-01" onChange={handleDatePickerChange} />);

	await user.click(screen.getByRole("button", { name: "달력 열기" }));
	await user.click(await screen.findByRole("gridcell", { name: "30" }));

	// [!code ++]
	expect(handleDatePickerChange).toHaveBeenCalledWith("2026-05-30");
});
