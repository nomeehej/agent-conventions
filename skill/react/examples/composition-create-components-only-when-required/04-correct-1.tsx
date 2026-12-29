// page/products/product-list-section.tsx
export const ProductListSection = () => {
	const responseProductListSuspense = useProductListSuspense();

	return (
		<ul className={clsx("productListSection__root")}>
			{responseProductListSuspense.data.items.map((product) => (
				<li key={product.id} className={clsx("productListSection__item")}>
					{product.name}
					{/* [!code ++] */}
					{product.status === "draft" && <DeleteProductButton productId={product.id} />}
				</li>
			))}
		</ul>
	);
};
