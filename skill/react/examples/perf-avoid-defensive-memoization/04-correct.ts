useEffect(function watchProducts() {
	return subscribeToProductChanges(props.products.map((product) => product.id));
}, [props.products]);
