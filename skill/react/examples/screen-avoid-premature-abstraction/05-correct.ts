export const useProductEditor = () => {
	const form = useForm<ProductEditorFormValues>();
	const [submitErrorMessage, setSubmitErrorMessage] = useState<string | null>(null);

	const mutationProductSave = useProductSave({
		mutation: {
			onError: (error, _variables, _onMutateResult, _context) => {
				setSubmitErrorMessage(formatSubmitErrorMessage(error));
			},
		},
	});

	return {form, mutationProductSave, submitErrorMessage};
};
