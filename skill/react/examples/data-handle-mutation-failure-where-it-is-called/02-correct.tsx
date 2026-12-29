// ----------------------------------------------------------------------------------------
// 상품 저장 요청
//
// 실패 문구는 호출한 이 화면이 폼 위에 표시합니다.
// ----------------------------------------------------------------------------------------
const mutationProductSave = useProductSave({
	mutation: {
		onSuccess: (_data, _variables, _onMutateResult, _context) => {
			void navigate("/products");
		},
		onError: (error, _variables, _onMutateResult, _context) => {
			setSubmitErrorMessage(toSubmitErrorMessage(error));
		},
	},
});

const handleSaveButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	if (mutationProductSave.isPending) return;

	mutationProductSave.mutate({data: buildProductSaveRequest(props.formValues)});
};
