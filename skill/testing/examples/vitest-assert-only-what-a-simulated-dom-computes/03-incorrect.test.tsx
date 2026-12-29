// src/component/ui/fold/fold.test.tsx
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Fold } from "@/component/ui/fold/fold";

test("긴 제목이 버튼 밖으로 넘치지 않습니다", () => {
	render(<Fold title="제주특별자치도 서귀포시 배송 정보와 도서 산간 추가 요금">서울시 중구 세종대로 110</Fold>);
	const button = screen.getByRole("button");

	// [!code error]
	expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth);
});
