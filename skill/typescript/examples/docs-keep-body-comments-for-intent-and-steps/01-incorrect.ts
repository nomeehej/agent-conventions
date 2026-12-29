const filterMatchedProducts = (products: Product[], keyword: string) => {
// [!code error]
	// keyword를 소문자로 바꿉니다.
	const lowerKeyword = keyword.trim().toLowerCase();

	return products.filter((product) => product.name.toLowerCase().includes(lowerKeyword));
};
