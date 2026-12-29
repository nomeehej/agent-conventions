// page/products/product-tree-section.tsx: 진입 파일 경계 안에서 같은 쿼리를 또 감쌉니다.
export const ProductTreeSection = () => {
	return (
		<Suspense fallback={<ProductTreeSkeleton />}>
			<ProductTreeInner />
		</Suspense>
	);
};
