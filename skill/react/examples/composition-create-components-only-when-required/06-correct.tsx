// page/products/product-tree-section.tsx
export const ProductTreeSection = () => {
	const [urlParams, setUrlParams] = useQueryStates(urlParsers);
	const [expandedItems, setExpandedItems] = useState<string[]>([]);

	const responseProductTreeSuspense = useProductTreeSuspense(
		{},
		{query: {select: (response) => ({categoryNodes: response.data.categoryNodes.map(toTreeData)})}},
	);

	// 새로고침해도 같은 화면이 되도록 선택한 분류를 URL에 기록합니다.
	const handleTreeSelectedItemsChange: TreeProps["onSelectedItemsChange"] = (itemId) => {
		if (itemId === null) return;

		void setUrlParams({categoryId: itemId});
	};

	return (
		<section className={clsx("productTreeSection__root")}>
			{responseProductTreeSuspense.data.categoryNodes.length > 0 && (
				<Tree
					items={responseProductTreeSuspense.data.categoryNodes}
					expandedItems={expandedItems}
					selectedItems={urlParams.categoryId}
					onExpandedItemsChange={setExpandedItems}
					onSelectedItemsChange={handleTreeSelectedItemsChange}
				/>
			)}
			{responseProductTreeSuspense.data.categoryNodes.length === 0 && <Empty description="분류가 없습니다" />}
		</section>
	);
};
