export const readStoredFilter = (storageKey: string): ProductFilter | undefined => {
	const stored = localStorage.getItem(storageKey);

	// [!code error]
	if (stored === null) return undefined;

	const parsed: unknown = JSON.parse(stored);

	// [!code error]
	if (!isProductFilter(parsed)) return undefined;

	return parsed;
};
