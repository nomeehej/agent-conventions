// [!code error]
// page/product-detail/product-status-badge.tsx
export interface ProductStatusBadgeProps {
	status: ProductStatus;
	children: ReactNode;
}

// [!code error]
export const ProductStatusBadge = (props: ProductStatusBadgeProps) => {
	return (
		<span
			className={clsx(
				"productDetailPage__statusBadge",
				props.status === "hidden" && "productDetailPage__statusBadge--hidden",
			)}
		>
			{props.children}
		</span>
	);
};
