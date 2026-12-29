export const OrderToolbar = () => {
// [!code error]
	useEffect(function showSelectedCount() {
// [!code error]
		document.title = `주문 ${selectedIds.length}건 선택`;
// [!code error]
	}, [selectedIds]);

	const [selectedIds, setSelectedIds] = useState<string[]>([]);

	const handleClearButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		setSelectedIds([]);
	};

// [!code error]
	const [isPanelOpen, setIsPanelOpen] = useState(false);

	const handlePanelOpenButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		setIsPanelOpen(true);
	};

	return (
		<section className={clsx("orderToolbar__root")}>
			<Button onClick={handleClearButtonClick}>비우기</Button>
			<Button onClick={handlePanelOpenButtonClick}>필터</Button>
			{isPanelOpen && <OrderFilterPanel />}
		</section>
	);
};
