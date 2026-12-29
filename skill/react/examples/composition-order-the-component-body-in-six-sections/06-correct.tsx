export const ProductListSection = () => {
	// [!code ++]
	const navigate = useNavigate();

	const [urlParams] = useQueryStates(urlParsers);
	// [!code ++]
	const [selectedIds, setSelectedIds] = useState<string[]>([]);

	const responseProductListSuspense = useProductListSuspense({page: urlParams.page});

	// [!code ++]
	const draftIds = responseProductListSuspense.data.items.filter((product) => product.status === "draft").map((product) => product.id);

	const handleDraftSelectButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		setSelectedIds(draftIds);
	};

	const handleCompareButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		void navigate(`/products/compare?ids=${selectedIds.join(",")}`);
	};

	// [!code ++]
	const isEveryDraftSelected = draftIds.length > 0 && draftIds.every((id) => selectedIds.includes(id));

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
