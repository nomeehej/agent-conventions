// page/products/product-list-section.tsx
export const ProductListSection = () => {
	const responseProductListSuspense = useProductListSuspense();

	return (
		<section className={clsx("productListSection__root")}>
			<p className={clsx("productListSection__total")}>상품 {responseProductListSuspense.data.total}개</p>
			<Table rows={responseProductListSuspense.data.items} />
		</section>
	);
};
