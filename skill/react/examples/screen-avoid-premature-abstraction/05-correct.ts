// ----------------------------------------------------------------------------------------
// 등록 화면과 수정 화면의 공용 편집 훅
//
// 두 화면이 저장 실패를 같은 문구로 표시해야 하므로 한 훅을 함께 부릅니다.
// ----------------------------------------------------------------------------------------
export const useProductEditor = () => {
	const form = useForm<ProductEditorFormValues>();
	const [submitErrorMessage, setSubmitErrorMessage] = useState<string | null>(null);

	const mutationProductSave = useProductSave({
		mutation: {
			onError: (error, _variables, _onMutateResult, _context) => {
				setSubmitErrorMessage(toSubmitErrorMessage(error));
			},
		},
	});

	return {form, mutationProductSave, submitErrorMessage};
};
