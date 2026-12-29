// [!code error]
const onChangeRef = useRef(props.onChange);

// [!code error]
useEffect(function keepLatestOnChange() {
// [!code error]
	onChangeRef.current = props.onChange;
// [!code error]
}, [props.onChange]);

useEffect(function watchProduct() {
	const unsubscribe = subscribeToProductChanges(props.productId, (change) => {
// [!code error]
		onChangeRef.current(change);
	});

	return unsubscribe;
}, [props.productId]);
