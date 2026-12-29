interface OrderDateFilterProps {
	value: string;
	onChange: (value: string) => void;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 날짜 필터
//
// @desc       주문을 조회할 날짜의 입력을 표시합니다.
// [!code ++]
// @exception  LegacyDatePicker에는 className을 전달할 수 없으므로, 배치용 div로 감쌉니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const OrderDateFilter = (props: OrderDateFilterProps) => (
	<div className={clsx("orderDateFilter__root")}>
		<LegacyDatePicker value={props.value} onChange={props.onChange} />
	</div>
);
