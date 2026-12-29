// page/products/product-list-section.tsx: 경계 하나 아래에서 요약 줄과 목록을 그립니다.
export const ProductListSection = () => {
	const responseProductListSuspense = useProductListSuspense();

	return (
		<section className={clsx("productListSection__root")}>
			<p className={clsx("productListSection__total")}>상품 {responseProductListSuspense.data.total}개</p>
			<Table rows={responseProductListSuspense.data.items} />
		</section>
	);
};
