export const ProductGuideButton = () => {
	const titleId = useId();
	const dialogRef = useRef<HTMLDialogElement>(null);

	const handleGuideOpenButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		dialogRef.current?.showModal();
	};

	const handleGuideCloseButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		dialogRef.current?.close();
	};

	return (
		<Fragment>
			<button type="button" onClick={handleGuideOpenButtonClick}>
				상품 등록 안내
			</button>

			<dialog ref={dialogRef} aria-labelledby={titleId}>
				<h2 id={titleId}>상품 등록 안내</h2>
				<button type="button" onClick={handleGuideCloseButtonClick}>
					닫기
				</button>
			</dialog>
		</Fragment>
	);
};
