// page/orders/orders-page.tsx
export const OrdersPage = () => {
	return (
		<Fragment>
			<OrderFilterPanel />
			{/* [!code ++] */}
			<Suspense fallback={<Spinner />}>
				{/* [!code ++] */}
				<OrderListSection />
				{/* [!code ++] */}
			</Suspense>
		</Fragment>
	);
};
