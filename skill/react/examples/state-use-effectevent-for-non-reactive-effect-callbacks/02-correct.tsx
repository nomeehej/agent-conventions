const handleProductChange = useEffectEvent((change: ProductChange) => {
	props.onChange(change);
});

useEffect(function watchProduct() {
	const unsubscribe = subscribeToProductChanges(props.productId, (change) => {
		handleProductChange(change);
	});

	return unsubscribe;
}, [props.productId]);
