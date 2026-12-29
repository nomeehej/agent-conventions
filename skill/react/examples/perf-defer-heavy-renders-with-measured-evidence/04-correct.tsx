const [keyword, setKeyword] = useState("");
const deferredKeyword = useDeferredValue(keyword);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검색어로 필터링된 행
//
// @desc       지연된 검색어와 일치하는 행을 반환합니다.
// @exception  행 12,000개의 필터링 시간이 180ms로 측정되어, 지연된 검색어가 변경된 경우에만 다시 계산합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const filteredRows = useMemo(() => {
	return rows.filter((row) => fuzzyMatchRow(row, deferredKeyword));
}, [deferredKeyword, rows]);

return <ProductListRows rows={filteredRows} />;
