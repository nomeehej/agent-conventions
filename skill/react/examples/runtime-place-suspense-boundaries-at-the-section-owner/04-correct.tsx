// page/orders/order-detail-modal.tsx
export const OrderDetailModal = NiceModal.create((props: OrderDetailModalProps) => {
	const modal = useModal();

	return (
		<Modal title="주문 상세" isOpen={modal.visible} onClose={modal.hide}>
			<ErrorBoundary fallback={<InlineErrorState />}>
				<Suspense fallback={<Spinner />}>
					<OrderDetailSection orderId={props.orderId} />
				</Suspense>
			</ErrorBoundary>
		</Modal>
	);
});
