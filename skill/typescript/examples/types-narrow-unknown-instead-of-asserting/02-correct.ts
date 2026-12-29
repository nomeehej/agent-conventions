const storedValue = localStorage.getItem("product-filter");
const parsedFilter: unknown = storedValue === null ? undefined : JSON.parse(storedValue);

const storedFilter = isProductFilter(parsedFilter) ? parsedFilter : undefined;
