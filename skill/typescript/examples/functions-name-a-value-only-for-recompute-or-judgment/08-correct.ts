const filterVisibleRows = (rows: Row[], keyword: string): Row[] => {
	const lowerKeyword = keyword.trim().toLowerCase();

	return rows.filter((row) => row.name.toLowerCase().includes(lowerKeyword));
};
