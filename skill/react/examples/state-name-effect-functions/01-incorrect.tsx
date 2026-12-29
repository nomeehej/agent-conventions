const handleProductChange = useEffectEvent((change: ProductChange) => {
	props.onChange(change);
});

// [!code error]
useEffect(() => {
	return subscribeToProductChanges(props.productId, (change) => handleProductChange(change));
}, [props.productId]);

// [!code error]
useEffect(() => {
	document.title = `상품 ${props.productId}`;
}, [props.productId]);
