import type {ZodType} from "zod";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 서버 요청 전송
//
// @desc  API 서버에 요청을 보내 본문을 계약으로 확인해 반환하며, 실패한 응답은 오류로 던집니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const sendRequest = async <Body>(path: string, schema: ZodType<Body>, init?: RequestInit): Promise<Body> => {
	const response = await fetch(`/api${path}`, init);
	if (!response.ok) throw new Error(`${response.status} ${path}`);

	return schema.parse(await response.json());
};
