// -----------------------------------------------------------------------------------------------------------------------------------------
// 첨부 파일이 포함된 상품 저장
//
// @desc        첨부 파일을 업로드한 후 상품을 저장하며, 저장된 상품을 반환합니다.
// [!code ++]
// @constraint  같은 이름의 상품이 있는 경우, 저장 요청이 거부됩니다.
// [!code ++]
// @caution     업로드와 저장을 동시에 실행하면, 저장 요청에서 파일의 ID가 누락됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const saveProductWithFiles = async (formValues: ProductFormValues, files: File[]) => {
	const attachmentIds = await uploadAttachments(files);

	return saveProduct(buildProductSaveRequest(formValues, attachmentIds));
};
