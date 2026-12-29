// [!code error]
export interface ProductPickerProps {
	categoryId?: string;
	excludedIds: readonly string[];
	onPick: (productId: string) => void;
}
