// src/component/ui/fold/fold.test.tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import "@testing-library/jest-dom/vitest";

import { Fold } from "@/component/ui/fold/fold";

test("제목을 누르면 내용이 펼쳐집니다", async () => {
	const user = userEvent.setup();
	render(<Fold title="배송 정보">서울시 중구 세종대로 110</Fold>);

	await user.click(screen.getByRole("button", { name: "배송 정보" }));

	// [!code ++]
	expect(screen.getByRole("button", { name: "배송 정보" })).toHaveAttribute("aria-expanded", "true");
});
