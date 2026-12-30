// page/product-edit/_function/build-product-changes.ts

export const buildProductChanges = (product: Product, formValues: ProductFormValues): Partial<ProductFormValues> => {
// [!code ++]
	const toChangedValue = (field: "name" | "categoryId") => (formValues[field] === product[field] ? undefined : formValues[field]);

	return {name: toChangedValue("name"), categoryId: toChangedValue("categoryId")};
};
