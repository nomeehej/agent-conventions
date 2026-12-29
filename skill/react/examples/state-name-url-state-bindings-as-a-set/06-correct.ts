// page/products/products-page.tsx
// [!code ++]
const urlParsers = {
	page: parseAsInteger.withDefault(pagination_default_page),
	keyword: parseAsString,
};

const [urlParams] = useQueryStates(urlParsers);
