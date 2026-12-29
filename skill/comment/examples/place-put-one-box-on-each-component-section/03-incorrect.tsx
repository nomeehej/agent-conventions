// -----------------------------------------------------------------------------------------------------------------------------------------
// 마감이 임박한 주문의 선택 영역
//
// @desc  마감이 임박한 주문을 한 번에 선택하는 버튼과 주문의 표를 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const DueSoonOrderSection = () => {
	// ---------------------------------------------------------------------------------------------------------------------------------------
	// 임박한 주문의 조회
	//
	// [!code error]
	// selectedRows               표에서 선택된 주문입니다. 페이지가 변경되어도 선택이 유지됩니다.
	// responseOrderListSuspense  취소된 주문을 포함한 전체 주문입니다.
	// [!code error]
	// dueSoonRows                마감이 임박한 주문입니다. 취소된 주문은 제외됩니다.
	// ---------------------------------------------------------------------------------------------------------------------------------------
	const [selectedRows, setSelectedRows] = useState<OrderRow[]>([]);
	const responseOrderListSuspense = useGetOrderListSuspense();
	const dueSoonRows = responseOrderListSuspense.data.items.filter((row) => row.isDueSoon && !row.isCancelled);

	const handleDueSoonButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		setSelectedRows(dueSoonRows);
	};

	return (
		<section className={clsx("dueSoonOrderSection__root")}>
			<Button disabled={dueSoonRows.length === 0} onClick={handleDueSoonButtonClick}>
				임박한 주문 선택
			</Button>
			<p>{selectedRows.length}건 선택됨</p>
			<Table rows={responseOrderListSuspense.data.items} />
		</section>
	);
};
