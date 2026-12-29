// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 초안 저장
//
// @desc        첨부 파일을 업로드한 후 상품을 저장하며, 저장된 상품을 반환합니다.
// [!code error]
// @constraint  이름이 빈 문자열인 경우, 저장하지 않고 종료합니다.
// [!code error]
// @caution     invalidateQueries를 호출하면, 표시 중인 조회가 다시 실행됩니다.
// @caution     저장하기 전에 캐시를 무효화하면, 이전 목록이 다시 캐시에 저장됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const submitProductDraft = async (draft: ProductDraft) => {
	if (draft.name.trim() === "") return;

	const attachmentIds = await uploadAttachments(draft.attachments);
	const savedProduct = await saveProduct({name: draft.name, attachmentIds});

	await queryClient.invalidateQueries({queryKey: productListQueryKey()});

	return savedProduct;
};
