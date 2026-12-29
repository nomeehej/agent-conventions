const buildProductSaveBody = (values: ProductFormValues) => {
	// 서버 계약의 snake_case 표기를 그대로 보냅니다.
	return {
// [!code ++]
		category_id: values.categoryId,
// [!code ++]
		product_name: values.name.trim(),
	};
};
