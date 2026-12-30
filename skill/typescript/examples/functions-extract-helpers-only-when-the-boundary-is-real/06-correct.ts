// page/product-edit/_function/build-product-changes.ts

export const buildProductChanges = (product: Product, formValues: ProductFormValues): Partial<ProductFormValues> => {
// [!code ++]
	const getChangedValue = (field: "name" | "categoryId") => (formValues[field] === product[field] ? undefined : formValues[field]);

	return {name: getChangedValue("name"), categoryId: getChangedValue("categoryId")};
};
