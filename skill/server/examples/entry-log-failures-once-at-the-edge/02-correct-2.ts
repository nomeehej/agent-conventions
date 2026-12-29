// src/module/log/_service/log-error.ts
const log_frame_count = 5;

interface LogErrorParams {
	place: string;
	error: unknown;
}

// ----------------------------------------------------------------------------------------
// 처리하지 못한 오류 하나를 로그에 남김
//
// 원인(cause)이 있으면 원인을 봄. Drizzle의 오류는 메시지에 쿼리의 값을 담기 때문임.
// code가 있으면 code만 남김. DB의 메시지에는 잘못된 값이 그대로 들어감.
// 난 자리는 스택에서 메시지 줄을 빼고 위치 줄만 남김.
// ----------------------------------------------------------------------------------------
// [!code ++]
export const logError = (params: LogErrorParams) => {
	const error = params.error instanceof Error ? params.error : new Error("Error가 아닌 값");
	const source = error.cause instanceof Error ? error.cause : error;
	const reason = "code" in source ? String(source.code) : source.message;
	const lines = error.stack === undefined ? [] : error.stack.split("\n").map((line) => line.trim());
	const frames = lines.filter((line) => line.startsWith("at ")).slice(0, log_frame_count);

	console.error(JSON.stringify({level: "error", place: params.place, reason, frames}));
};
