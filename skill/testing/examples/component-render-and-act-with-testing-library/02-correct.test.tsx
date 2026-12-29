// src/component/ui/fold/fold.browser.test.tsx
import { render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { Fold } from "@/component/ui/fold/fold";

// [!code ++]
afterEach(async () => {
	await userEvent.unhover(document.body);
});

test("포인터를 올리면 제목에 밑줄이 생깁니다", async () => {
	render(<Fold title="배송 정보">서울시 중구 세종대로 110</Fold>);
	const button = screen.getByRole("button", { name: "배송 정보" });

	// [!code ++]
	await userEvent.hover(button);

	expect(getComputedStyle(button).textDecorationLine).toBe("underline");
});
