// page/products/product-sidebar.tsx
export const ProductSidebar = () => {
	const [expandedItems, setExpandedItems] = useState<string[]>([]);

	return <Tree expandedItems={expandedItems} onExpandedItemsChange={setExpandedItems} />;
};
