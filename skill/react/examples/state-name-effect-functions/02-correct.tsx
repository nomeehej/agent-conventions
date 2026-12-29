const handleProductChange = useEffectEvent((change: ProductChange) => {
	props.onChange(change);
});

// [!code ++]
useEffect(function watchProduct() {
	return subscribeToProductChanges(props.productId, (change) => handleProductChange(change));
}, [props.productId]);

// [!code ++]
useEffect(function showProductTitle() {
	document.title = `상품 ${props.productId}`;
}, [props.productId]);
