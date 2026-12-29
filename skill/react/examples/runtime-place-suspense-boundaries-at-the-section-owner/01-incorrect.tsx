// page/orders/orders-page.tsx
export const OrdersPage = () => {
	// [!code error]
	const responseOrderListSuspense = useGetOrderListSuspense();

	return (
		<Fragment>
			<OrderFilterPanel />
			<Table rows={responseOrderListSuspense.data.items} />
		</Fragment>
	);
};
