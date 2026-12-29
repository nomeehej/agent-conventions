// ----------------------------------------------------------------------------------------
// PRODUCT STOCK ROW
//
// onHand     Units in the warehouse, including the reserved ones.
// available  Units that can be sold now.
// undefined  The stock of this product is not tracked.
// ----------------------------------------------------------------------------------------
export interface ProductStockRow {
	productId: string;
	onHand?: number;
	reserved?: number;
	available?: number;
}
