// page/product-edit/_function/build-product-changes.ts

export const buildProductChanges = (product: Product, formValues: ProductFormValues): Partial<ProductFormValues> => {
// [!code ++]
	const findChangedValue = (field: "name" | "categoryId") => (formValues[field] === product[field] ? undefined : formValues[field]);

	return {name: findChangedValue("name"), categoryId: findChangedValue("categoryId")};
};
