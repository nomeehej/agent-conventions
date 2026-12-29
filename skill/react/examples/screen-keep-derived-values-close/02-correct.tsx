// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 표 영역
//
// @desc        상품의 목록을 표로 표시하며, 선택된 행이 있는 경우 일괄 삭제 막대를 함께 표시합니다.
// @constraint  선택된 행은 URL에 저장하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const ProductTableSection = () => {
	const responseProductListSuspense = useProductListSuspense();

	const [selectedRows, setSelectedRows] = useState<ProductRow[]>([]);

	const handleTableRowSelect: TableProps<ProductRow>["onRowSelect"] = (rows) => {
		setSelectedRows(rows);
	};

	return (
		<Fragment>
			<Table rows={responseProductListSuspense.data.items} onRowSelect={handleTableRowSelect} />

{/* [!code ++] */}
			{selectedRows.length > 0 && (
// [!code ++]
				<ProductBulkActionBar label={`${selectedRows.length}건 삭제`} />
// [!code ++]
			)}
		</Fragment>
	);
};
