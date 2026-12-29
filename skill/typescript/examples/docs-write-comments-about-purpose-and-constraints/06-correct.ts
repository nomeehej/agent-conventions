export const fetchOrderList = async (): Promise<Order[]> => {
	const orders = await client.get<Order[]>("/orders");

	// [!code ++]
	// 서버가 orderedAt이 같은 주문의 순서를 보장하지 않습니다.
	// [!code ++]
	// 그래서 id를 한 번 더 걸어 새로고침해도 순서가 바뀌지 않게 합니다.
	return orderBy(orders, ["orderedAt", "id"], ["desc", "asc"]);
};
