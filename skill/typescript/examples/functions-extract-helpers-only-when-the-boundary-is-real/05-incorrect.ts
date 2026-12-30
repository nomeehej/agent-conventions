// page/product-edit/_function/build-product-changes.ts

export const buildProductChanges = (product: Product, formValues: ProductFormValues): Partial<ProductFormValues> => {
	return {
// [!code error]
		name: formValues.name === product.name ? undefined : formValues.name,
// [!code error]
		categoryId: formValues.categoryId === product.categoryId ? undefined : formValues.categoryId,
	};
};
