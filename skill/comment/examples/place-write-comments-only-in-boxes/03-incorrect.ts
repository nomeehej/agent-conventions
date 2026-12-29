export interface ProductListQuery {
	// [!code error]
	// 조회할 상품의 상태입니다. 값이 없는 경우, 전체 상태가 조회됩니다.
	status?: ProductStatus;
	// [!code error]
	// 조회할 페이지의 번호입니다. 첫 번째 페이지는 1입니다.
	page: number;
}
