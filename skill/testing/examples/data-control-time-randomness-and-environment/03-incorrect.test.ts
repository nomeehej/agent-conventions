// src/util/request/retry-request.test.ts
import { expect, test, vi } from "vitest";

import { retryRequest } from "@/util/request/retry-request";

test("첫 요청이 실패하면 3초 뒤에 다시 요청합니다", async () => {
	const request = vi.fn().mockRejectedValueOnce(new Error("연결 실패")).mockResolvedValue("주문 목록");

	const response = retryRequest(request);
	// [!code error]
	await new Promise((resolve) => setTimeout(resolve, 3100));

	expect(request).toHaveBeenCalledTimes(2);
	expect(await response).toBe("주문 목록");
});
