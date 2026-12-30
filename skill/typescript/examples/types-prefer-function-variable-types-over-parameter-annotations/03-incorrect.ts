// [!code error]
const trimRequest = (request: string): string => {
	return request.trim();
};

// [!code error]
const normalizeSearchRequest = (request: string): string => {
	return request.replaceAll(/\s+/g, " ").trim();
};

// [!code error]
export const sendRequest = (request: string, normalizeRequest: (request: string) => string): Promise<void> => {
	return client.post("/requests", normalizeRequest(request));
};

sendRequest(" 초록 셔츠 ", trimRequest);
sendRequest(" 초록   셔츠 ", normalizeSearchRequest);
