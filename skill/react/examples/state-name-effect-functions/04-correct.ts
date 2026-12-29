const focusNameInput = () => {
	productNameInputRef.current?.focus();
	productNameInputRef.current?.select();
};

const handleNameEditButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	focusNameInput();
};

// [!code ++]
useEffect(function startWithNameInput() {
	focusNameInput();
}, []);
