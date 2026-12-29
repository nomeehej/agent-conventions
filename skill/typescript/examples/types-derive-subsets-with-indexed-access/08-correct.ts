// ----------------------------------------------------------------------------------------
// 주문 내보내기 표 칸 표시 계약
//
// align과 padding은 TableCell로 그대로 전달합니다.
//
//   align
//      칸 정렬입니다. TableCell에서는 선택 필드입니다. 이 표는 칸마다 필수로 둡니다.
//
//   padding
//      칸 여백입니다. normal과 none만 받습니다. checkbox 칸은 없습니다.
// ----------------------------------------------------------------------------------------
interface OrderExportCell {
// [!code ++]
	align: NonNullable<TableCellProps["align"]>;
// [!code ++]
	padding?: Extract<TableCellProps["padding"], "normal" | "none">;
}
