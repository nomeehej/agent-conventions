// [!code ++]
type ToRequest = (request: string) => string;

// [!code ++]
const toRequest: ToRequest = (request) => request.trim();

// [!code ++]
const toSearchRequest: ToRequest = (request) => request.replaceAll(/\s+/g, " ").trim();

// [!code ++]
export const sendRequest = (request: string, toBody: ToRequest): Promise<void> => client.post("/requests", toBody(request));

sendRequest(" 초록 셔츠 ", toRequest);
sendRequest(" 초록   셔츠 ", toSearchRequest);
