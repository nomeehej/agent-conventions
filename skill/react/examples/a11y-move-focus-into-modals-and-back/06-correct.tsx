export const ProductMemoDialog = (props: ProductMemoDialogProps) => {
	const titleId = useId();

	const showModalOnMount = (dialog: HTMLDialogElement | null) => {
		if (dialog !== null && !dialog.open) dialog.showModal();
	};

	const handleCloseButtonClick: MouseEventHandler<HTMLButtonElement> = (event) => {
		event.currentTarget.closest("dialog")?.close();
	};

	return (
		<dialog ref={showModalOnMount} aria-labelledby={titleId} onClose={props.onClose}>
			<h2 id={titleId}>상품 메모</h2>
			<ProductMemoForm productId={props.productId} />
			<button type="button" onClick={handleCloseButtonClick}>
				닫기
			</button>
		</dialog>
	);
};
