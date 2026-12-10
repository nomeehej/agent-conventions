// [!code error]
// page/product-detail/product-status-badge.tsx
export interface ProductStatusBadgeProps {
	status: ProductStatus;
	children: ReactNode;
}

// 도메인 타입만 쓰고 화면 타입과 훅은 쓰지 않는다. 이 화면에서만 쓰여 page에 남아 있다.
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
