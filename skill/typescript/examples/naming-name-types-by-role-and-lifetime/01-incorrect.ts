// [!code error]
interface OrderViewModel {
	rows: OrderRow[];
	filters: OrderFilters;
}

// [!code error]
const orderVM: OrderViewModel = response.data;
