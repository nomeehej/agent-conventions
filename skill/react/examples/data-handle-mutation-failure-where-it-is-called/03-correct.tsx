// -----------------------------------------------------------------------------------------------------------------------------------------
// 저장 버튼의 클릭 처리
//
// @desc     양식에 입력된 값으로 상품 저장을 요청합니다.
// @caution  버튼이 비활성화되기 전에 다시 클릭한 경우에도, 저장은 한 번만 요청되어야 합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const handleSaveButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	if (mutationProductSave.isPending) return;

	mutationProductSave.mutate({data: buildProductSaveRequest(props.formValues)});
};

<Button disabled={mutationProductSave.isPending} onClick={handleSaveButtonClick}>
	저장
</Button>;
