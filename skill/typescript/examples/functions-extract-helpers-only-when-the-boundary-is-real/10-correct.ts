// page/orders/_function/start-order-sync.ts

export const startOrderSync = (socket: OrderSocket, orderViews: OrderView[]) => {
// [!code ++]
	const saveLines = (order: Order, orderView: OrderView) => {
		order.lines.forEach((line) => {
			if (line.amount === 0) {
				orderView.removeLine(line.id);
				return;
			}

			orderView.saveLine(line);
		});
	};

	socket.on("change", (event) => {
		event.orders.forEach((order) => {
			orderViews.forEach((orderView) => {
// [!code ++]
				saveLines(order, orderView);
			});
		});
	});
};
