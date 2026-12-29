// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 목록 한 페이지의 요청 조건
//
// page     1부터 시작하는 페이지 번호입니다.
// keyword  상품의 이름을 찾는 검색어입니다. 없는 경우, 전체 목록이 조회됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ProductPageRequest {
	baseUrl: string;
	page: number;
	pageSize: number;
	keyword?: string;
}

const fetchProductPage = (request: ProductPageRequest): Promise<ProductPage> => client.get(`${request.baseUrl}/products`, {
		params: {page: request.page, pageSize: request.pageSize, keyword: request.keyword},
	});

fetchProductPage({baseUrl: api_base_url, page: urlParams.page, pageSize: pagination_default_page_size});
