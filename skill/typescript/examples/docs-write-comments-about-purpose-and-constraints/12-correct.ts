// service/order/fetch-order-list.ts

// ----------------------------------------------------------------------------------------
// 주문 목록
//
// [!code ++]
// 응답 순서를 그대로 쓰면 새로고침마다 목록 순서가 바뀌므로 최신 주문순으로 정렬합니다.
// [!code ++]
// 서버가 같은 orderedAt의 순서를 보장하지 않으므로 id 오름차순을 한 번 더 겁니다.
// ----------------------------------------------------------------------------------------
export const fetchOrderList = async (): Promise<Order[]> => {
	const orders = await client.get<Order[]>("/orders");

	return orderBy(orders, ["orderedAt", "id"], ["desc", "asc"]);
};
