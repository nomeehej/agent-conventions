// page/product-detail/_function/build-product-save-request.ts

// ----------------------------------------------------------------------------------------
// 상품 저장 요청 조립
//
// 서버가 앞뒤 공백이 붙은 name을 거부합니다.
// ----------------------------------------------------------------------------------------
export const buildProductSaveRequest = (values: ProductFormValues) => ({body: {name: values.name.trim()}});
