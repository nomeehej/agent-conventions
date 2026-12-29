// src/module/log/_service/log-error.ts
const log_frame_count = 5;

interface LogErrorParams {
	place: string;
	error: unknown;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 오류 기록
//
// @desc     오류가 발생한 위치, 원인, 호출 경로를 한 줄의 JSON으로 기록합니다.
// @caution  Drizzle과 DB의 오류 메시지에는 쿼리의 값이 포함되므로, code가 있는 경우 메시지 대신 code를 기록합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
// [!code ++]
export const logError = (params: LogErrorParams) => {
	const error = params.error instanceof Error ? params.error : new Error("Error가 아닌 값");
	const source = error.cause instanceof Error ? error.cause : error;
	const reason = "code" in source ? String(source.code) : source.message;
	const lines = error.stack === undefined ? [] : error.stack.split("\n").map((line) => line.trim());
	const frames = lines.filter((line) => line.startsWith("at ")).slice(0, log_frame_count);

	console.error(JSON.stringify({level: "error", place: params.place, reason, frames}));
};
