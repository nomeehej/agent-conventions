// [!code error]
// 원본에서 TableCellProps.align은 선택 필드입니다. padding은 normal, checkbox, none입니다.

// ----------------------------------------------------------------------------------------
// 주문 내보내기 표 칸 표시 계약
//
//   padding
//      칸 여백입니다. checkbox 칸은 없습니다.
// ----------------------------------------------------------------------------------------
interface OrderExportCell {
// [!code error]
	align: "inherit" | "left" | "center" | "right" | "justify";
// [!code error]
	padding?: "normal" | "none";
}
