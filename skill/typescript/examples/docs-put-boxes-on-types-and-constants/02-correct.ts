// ----------------------------------------------------------------------------------------
// 상품 재고 행
//
// [!code ++]
// onHand     창고에 있는 수입니다. 예약된 수를 포함합니다.
// [!code ++]
// available  지금 팔 수 있는 수입니다. onHand에서 reserved를 뺍니다.
// [!code ++]
// leadTime   다시 들어올 때까지 걸리는 시간입니다. 단위는 일입니다.
// [!code ++]
// undefined  재고를 세지 않는 상품입니다.
// ----------------------------------------------------------------------------------------
export interface ProductStockRow {
	productId: string;
	onHand?: number;
	reserved?: number;
	available?: number;
	leadTime?: number;
}
