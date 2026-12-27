const mutationProductRemove = useProductRemove({
	mutation: {
		onSuccess: (_data, _variables, _onMutateResult, _context) => {
			dialogRef.current?.close();
			props.listTitleRef.current?.focus();
		},
	},
});
