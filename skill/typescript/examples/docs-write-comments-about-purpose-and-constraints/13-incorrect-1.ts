// service/product/fetch-product-list.ts

// [!code error]
/**
 * 상품 목록을 조회합니다. 조회 실패 처리는 호출부가 맡습니다.
 */
export const fetchProductList = async (): Promise<Product[]> => {
	return await client.get("/products");
};
