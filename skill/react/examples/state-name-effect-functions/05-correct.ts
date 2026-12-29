const handleWindowKeyDown = (event: KeyboardEvent) => {
	if (event.key === "Escape") dialogRef.current?.close();
};

useEffect(function closeOnEscape() {
	window.addEventListener("keydown", handleWindowKeyDown);

	// [!code ++]
	return () => window.removeEventListener("keydown", handleWindowKeyDown);
}, []);

const handleStatusFilterClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	// [!code ++]
	startTransition(() => setStatusFilter("draft"));
};
