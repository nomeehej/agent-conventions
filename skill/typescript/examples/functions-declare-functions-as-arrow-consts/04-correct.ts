export const cellFormatterByValueType = {
	text: (value: string): string => value.trim(),
} as const;

export const filterDraftProducts = (products: Product[]): Product[] => products.filter((product) => product.status === "draft");
