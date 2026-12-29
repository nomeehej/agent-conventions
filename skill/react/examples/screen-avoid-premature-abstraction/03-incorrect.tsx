// page/products/products-page.tsx
// useProductFilterForm은 두 useState를 돌려주기만 합니다. 이 화면 하나만 이 훅을 부릅니다.
import {useProductFilterForm} from "@/page/products/_hook/use-product-filter-form";

export const ProductsPage = () => {
	const productFilterForm = useProductFilterForm();

	return <ProductFilterBar keyword={productFilterForm.keyword} />;
};
