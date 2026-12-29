// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 초안 저장
//
// @desc     첨부 파일을 업로드한 후 상품을 저장하며, 저장된 상품을 반환합니다.
// @caution  저장하기 전에 캐시를 무효화하면, 이전 목록이 다시 캐시에 저장됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const submitProductDraft = async (draft: ProductDraft) => {
	if (draft.name.trim() === "") return;

	const attachmentIds = await uploadAttachments(draft.attachments);
	const savedProduct = await saveProduct({name: draft.name, attachmentIds});

	await queryClient.invalidateQueries({queryKey: productListQueryKey()});

	return savedProduct;
};
