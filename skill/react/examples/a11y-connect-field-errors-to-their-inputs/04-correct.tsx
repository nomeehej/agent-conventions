const handleProductFormSubmit: SubmitEventHandler<HTMLFormElement> = (event) => {
	event.preventDefault();

	if (productName === "") {
		setProductNameError("상품 이름을 입력해 주세요.");
		setSubmitErrorMessage("입력 오류가 1건 있습니다.");
		productNameInputRef.current?.focus();
		return;
	}

	props.onProductNameSubmit(productName);
};
