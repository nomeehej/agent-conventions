// 서버가 채우는 시각만 빼므로 새 필드는 자동으로 들어옵니다.
// [!code ++]
type ExportRequestBody = Omit<GeneratedExportRequest, "requestedAt">;
