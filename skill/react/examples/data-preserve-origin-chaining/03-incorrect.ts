// [!code error]
const {items} = responseProductSearchSuspense.data;

useEffect(function reportNoResult() {
// [!code error]
	if (items.length > 0) return;

	reportEmptySearch(urlParams.keyword);
// [!code error]
}, [items, urlParams.keyword]);
