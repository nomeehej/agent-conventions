const formatRowLabel = (row: ProductRow): string => {
// [!code error]
	if (isNil(row.name)) return row.id;

	return row.name.trim();
};
