// page/products/product-sidebar-panel.tsx
// [!code error]
export const ProductSidebarPanel = (props: ProductSidebarPanelProps) => {
	return <section className={clsx("productSidebarPanel__root")}>{props.children}</section>;
};
