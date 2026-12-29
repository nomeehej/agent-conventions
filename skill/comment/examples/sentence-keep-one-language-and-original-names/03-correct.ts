// -----------------------------------------------------------------------------------------------------------------------------------------
// Product stock
//
// onHand     Units in the warehouse, including the reserved ones.
// available  Units that can be sold now.
//
// @caution  A missing value means that the stock of this product is not tracked.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface ProductStock {
	productId: string;
	onHand?: number;
	available?: number;
}
