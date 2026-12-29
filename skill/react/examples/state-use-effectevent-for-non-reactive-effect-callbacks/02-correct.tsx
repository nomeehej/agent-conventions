// 항상 최신 onChange를 부릅니다. 구독은 productId가 바뀔 때만 다시 시작합니다.
const handleProductChange = useEffectEvent((change: ProductChange) => {
	props.onChange(change);
});

useEffect(function watchProduct() {
	const unsubscribe = subscribeToProductChanges(props.productId, (change) => {
		handleProductChange(change);
	});

	return unsubscribe;
}, [props.productId]);
