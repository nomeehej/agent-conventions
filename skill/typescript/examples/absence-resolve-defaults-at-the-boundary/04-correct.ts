const urlParsers = {
	pageSize: parseAsInteger.withDefault(pagination_default_page_size),
};

const [query] = useQueryStates(urlParsers);

fetchProducts({pageSize: query.pageSize});
setVisibleRowCount(query.pageSize);
