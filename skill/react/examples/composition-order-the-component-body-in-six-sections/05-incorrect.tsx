export const ProductListSection = () => {
	const [urlParams] = useQueryStates(urlParsers);
	const responseProductListSuspense = useProductListSuspense({page: urlParams.page});
	// [!code error]
	const draftIds = responseProductListSuspense.data.items.filter((product) => product.status === "draft").map((product) => product.id);
	// [!code error]
	const [selectedIds, setSelectedIds] = useState<string[]>([]);
	// [!code error]
	const isEveryDraftSelected = draftIds.length > 0 && draftIds.every((id) => selectedIds.includes(id));
	// [!code error]
	const navigate = useNavigate();

	const handleDraftSelectButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		setSelectedIds(draftIds);
	};

	const handleCompareButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		void navigate(`/products/compare?ids=${selectedIds.join(",")}`);
	};

	return (
		<section className={clsx("productListSection__root")}>
			<Button disabled={draftIds.length === 0} onClick={handleDraftSelectButtonClick}>
				작성 중인 상품 선택
			</Button>
			<Button onClick={handleCompareButtonClick}>비교</Button>
			{isEveryDraftSelected && <p>작성 중인 상품을 모두 선택했습니다.</p>}
			<Table rows={responseProductListSuspense.data.items} />
		</section>
	);
};
