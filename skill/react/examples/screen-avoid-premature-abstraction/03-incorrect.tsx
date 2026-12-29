// page/products/products-page.tsx
import {useProductFilterForm} from "@/page/products/_hook/use-product-filter-form";

export const ProductsPage = () => {
	const productFilterForm = useProductFilterForm();

	return <ProductFilterBar keyword={productFilterForm.keyword} />;
};
