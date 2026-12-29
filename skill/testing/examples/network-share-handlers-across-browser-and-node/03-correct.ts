// test/_fixture/create-mock-route.ts
import { Buffer } from "node:buffer";
import { getResponse } from "msw";

import type { Route } from "@playwright/test";
import type { RequestHandler } from "msw";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모의 라우트 생성
//
// @desc        요청을 핸들러에 전달하고, 핸들러의 응답을 브라우저에 반환하는 함수를 생성합니다.
// @constraint  처리되지 않은 요청은 외부로 전송하지 않으며, 오류로 처리합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const createMockRoute = (handlers: RequestHandler[]) => {
	return async (route: Route) => {
		const request = route.request();
		const requestBody = request.postDataBuffer();
		// [!code ++]
		const response = await getResponse(handlers, new Request(request.url(), {
			method: request.method(),
			headers: await request.allHeaders(),
			body: requestBody === null ? undefined : new Uint8Array(requestBody),
		}), { baseUrl: new URL(request.url()).origin });
		if (!response || response.headers.get("x-msw-intention") === "passthrough") {
			throw new Error(`Unhandled mock API: ${request.method()} ${request.url()}`);
		}

		const cookies = response.headers.getSetCookie();

		await route.fulfill({
			status: response.status,
			headers: {
				...Object.fromEntries(response.headers),
				...(cookies.length > 0 ? { "set-cookie": cookies.join("\n") } : {}),
			},
			body: Buffer.from(await response.arrayBuffer()),
		});
	};
};
