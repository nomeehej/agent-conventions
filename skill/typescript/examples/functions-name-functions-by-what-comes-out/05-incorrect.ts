// page/orders/_function/build-order-table.ts

export const buildOrderTable = (rows: OrderRow[], isLoading: boolean) => {
// [!code error]
	const findTableState = () => {
		if (isLoading) return "loading";
		if (rows.length === 0) return "empty";

		return undefined;
	};

	return {rows, state: findTableState()};
};
