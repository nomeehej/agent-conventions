// page/orders/_function/start-order-sync.ts

export const startOrderSync = (socket: OrderSocket, orderViews: OrderView[]) => {
	socket.on("change", (event) => {
		event.orders.forEach((order) => {
			orderViews.forEach((orderView) => {
// [!code error]
				order.lines.forEach((line) => {
// [!code error]
					if (line.amount === 0) {
						orderView.removeLine(line.id);
						return;
					}

					orderView.saveLine(line);
				});
			});
		});
	});
};
