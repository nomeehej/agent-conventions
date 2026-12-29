// src/module/log/_service/log-error.ts
const log_frame_count = 5;

interface LogErrorParams {
	place: string;
	error: unknown;
}

// [!code ++]
export const logError = (params: LogErrorParams) => {
	const error = params.error instanceof Error ? params.error : new Error("Error가 아닌 값");
	// Drizzle 오류와 DB 오류의 메시지에는 쿼리의 값이 그대로 들어갑니다.
	// 그래서 원인을 먼저 보고, code가 있으면 메시지 대신 code만 남깁니다.
	const source = error.cause instanceof Error ? error.cause : error;
	const reason = "code" in source ? String(source.code) : source.message;
	const lines = error.stack === undefined ? [] : error.stack.split("\n").map((line) => line.trim());
	const frames = lines.filter((line) => line.startsWith("at ")).slice(0, log_frame_count);

	console.error(JSON.stringify({level: "error", place: params.place, reason, frames}));
};
