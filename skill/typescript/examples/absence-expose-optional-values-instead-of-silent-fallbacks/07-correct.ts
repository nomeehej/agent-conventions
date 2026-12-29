// 주문이 없는 상태는 Map에 키가 없으므로 건수를 0으로 셉니다.
const statusCounts = editable_order_statuses.map((status) => ({status, count: orderCountByStatus.get(status) ?? 0}));
