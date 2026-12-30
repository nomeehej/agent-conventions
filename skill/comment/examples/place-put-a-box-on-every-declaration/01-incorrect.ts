// [!code error]
export const getStatusLabel = (row: OrderRow): StatusLabel => {
	if (row.isCancelled) return "취소";
	if (row.isDueSoon) return "임박";

	return "진행";
};
