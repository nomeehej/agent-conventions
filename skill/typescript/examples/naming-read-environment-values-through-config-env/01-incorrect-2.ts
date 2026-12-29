// service/order-export-client.ts
// 다른 파일이 같은 키를 다시 조회하고 같은 리터럴 기본값을 중복합니다.
const orderExportBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000";
