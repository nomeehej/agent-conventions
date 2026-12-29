const filterOverdueLines = (order: Order): OrderLine[] => {
	const overdueIds = new Set(order.overdueLineIds);

	return order.lines.filter((line) => overdueIds.has(line.id));
};
