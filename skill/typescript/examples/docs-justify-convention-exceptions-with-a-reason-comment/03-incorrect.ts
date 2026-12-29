// [!code error]
// 예외: 안전하게 다시 계산하지 않도록 메모이제이션합니다.
const filteredRows = useMemo(() => {
	return rows.filter((row) => matchRow(row, deferredKeyword));
}, [deferredKeyword, rows]);
