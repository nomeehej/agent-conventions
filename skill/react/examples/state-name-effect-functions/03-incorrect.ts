const focusNameInput = () => {
	productNameInputRef.current?.focus();
	productNameInputRef.current?.select();
};

const handleNameEditButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	focusNameInput();
};

// [!code error]
useEffect(function focusNameInput() {
	// [!code error]
	focusNameInput();
}, []);
