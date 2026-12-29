// ----------------------------------------------------------------------------------------
// [!code error]
// 상품 초안 저장
//
// [!code error]
// 첨부를 올리고 본문을 저장한 뒤 목록을 다시 읽습니다.
// ----------------------------------------------------------------------------------------
const submitProductDraft = async (draft: ProductDraft) => {
	// [!code error]
	// 1. 이름을 확인합니다.
	if (!draft.name.trim()) return;

	// [!code error]
	// 2. 첨부를 올리고 저장합니다.
	const uploadedAttachments = await uploadAttachments(draft.attachments);
	const savedProduct = await saveProduct({name: draft.name, attachments: uploadedAttachments});

	// [!code error]
	// 3. 목록을 무효화합니다.
	await queryClient.invalidateQueries({queryKey: productListQueryKey()});

	return savedProduct;
};
