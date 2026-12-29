// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 저장 요청 생성
//
// @desc        양식에 입력된 값으로 상품 저장 요청의 본문을 생성하여 반환합니다.
// @constraint  앞뒤에 공백이 있는 값은 서버에서 거부됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildProductSaveRequest = (formValues: ProductFormValues) => ({
	categoryId: formValues.categoryId,
	description: formValues.description.trim(),
	name: formValues.name.trim(),
});
