// [!code error]
export const chooseStatusLabel = (row: OrderRow): StatusLabel => {
	if (row.isCancelled) return "취소";
	if (row.isDueSoon) return "임박";

	return "진행";
};
