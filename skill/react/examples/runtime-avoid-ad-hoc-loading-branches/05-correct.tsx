// page/orders/order-list-section.tsx
export const OrderListSection = () => {
	const responseOrderListSuspense = useGetOrderListSuspense();
	const responseUnpaidOrderCount = useGetUnpaidOrderCount();

	return (
		<section className={clsx("orderListSection__root")}>
			<h2 className={clsx("orderListSection__title")}>
				주문
				{responseUnpaidOrderCount.data !== undefined && <span className={clsx("orderListSection__badge")}>{responseUnpaidOrderCount.data.count}</span>}
			</h2>
			<Table rows={responseOrderListSuspense.data.items} />
		</section>
	);
};
