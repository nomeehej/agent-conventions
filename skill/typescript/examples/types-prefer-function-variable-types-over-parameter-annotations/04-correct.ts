// [!code ++]
type NormalizeRequest = (request: string) => string;

// [!code ++]
const trimRequest: NormalizeRequest = (request) => request.trim();

// [!code ++]
const normalizeSearchRequest: NormalizeRequest = (request) => request.replaceAll(/\s+/g, " ").trim();

// [!code ++]
export const sendRequest = (request: string, normalizeRequest: NormalizeRequest): Promise<void> => client.post("/requests", normalizeRequest(request));

sendRequest(" 초록 셔츠 ", trimRequest);
sendRequest(" 초록   셔츠 ", normalizeSearchRequest);
