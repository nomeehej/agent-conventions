const mutationProductRemove = useProductRemove({
	mutation: {
		onSuccess: (_data, _variables, _onMutateResult, _context) => {
// [!code error]
			dialogRef.current?.close();
		},
	},
});
