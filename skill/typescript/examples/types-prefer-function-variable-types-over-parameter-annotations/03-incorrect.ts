// [!code error]
const toRequest = (request: string): string => {
	return request.trim();
};

// [!code error]
const toSearchRequest = (request: string): string => {
	return request.replaceAll(/\s+/g, " ").trim();
};

// [!code error]
export const sendRequest = (request: string, toBody: (request: string) => string): Promise<void> => {
	return client.post("/requests", toBody(request));
};

sendRequest(" 초록 셔츠 ", toRequest);
sendRequest(" 초록   셔츠 ", toSearchRequest);
