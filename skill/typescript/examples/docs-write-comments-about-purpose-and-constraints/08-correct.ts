export const saveProduct = async (product: Product): Promise<void> => {
	// [!code ++]
	// 서버가 본문 없이 답하므로 응답을 읽지 않습니다.
	await client.post("/products", product);
};
