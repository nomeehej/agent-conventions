// ----------------------------------------------------------------------------------------
// 상품 재고 행
// ----------------------------------------------------------------------------------------
export interface ProductStockRow {
	// [!code error]
	// 상품 ID입니다.
	productId: string;
	// [!code error]
	// 창고에 있는 수입니다. 예약된 수를 포함합니다.
	onHand?: number;
	// [!code error]
	// 예약된 수입니다.
	reserved?: number;
	// [!code error]
	// 지금 팔 수 있는 수입니다. onHand에서 reserved를 뺍니다.
	available?: number;
	// [!code error]
	// 다시 들어올 때까지 걸리는 시간입니다. 단위는 일입니다.
	leadTime?: number;
}
