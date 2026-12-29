// ----------------------------------------------------------------------------------------
// 주문 내보내기 표의 칸
//
// align    TableCell에서는 선택 필드지만 이 표는 칸마다 정합니다.
// padding  checkbox 칸이 없어 normal과 none만 받습니다.
// ----------------------------------------------------------------------------------------
interface OrderExportCell {
// [!code ++]
	align: NonNullable<TableCellProps["align"]>;
// [!code ++]
	padding?: Extract<TableCellProps["padding"], "normal" | "none">;
}
