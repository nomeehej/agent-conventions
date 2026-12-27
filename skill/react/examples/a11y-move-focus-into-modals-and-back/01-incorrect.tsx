export const ProductGuideButton = () => {
	const titleId = useId();
	const [isGuideOpen, setIsGuideOpen] = useState(false);

	const handleGuideOpenButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		setIsGuideOpen(true);
	};

	const handleGuideCloseButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		setIsGuideOpen(false);
	};

	return (
		<Fragment>
			<button type="button" onClick={handleGuideOpenButtonClick}>
				상품 등록 안내
			</button>

// [!code error]
			<dialog open={isGuideOpen} aria-labelledby={titleId}>
				<h2 id={titleId}>상품 등록 안내</h2>
				<button type="button" onClick={handleGuideCloseButtonClick}>
					닫기
				</button>
			</dialog>
		</Fragment>
	);
};
