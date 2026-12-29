export const buildProductSaveRequest = (formValues: ProductFormValues) => {
	return {
		categoryId: formValues.categoryId,
		// 서버가 앞뒤 공백이 붙은 값을 거부합니다.
		description: formValues.description.trim(),
		name: formValues.name.trim(),
	};
};
