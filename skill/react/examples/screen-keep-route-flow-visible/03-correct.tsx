// page/products/product-list-section.tsx

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 목록 영역
//
// @desc        URL의 페이지 번호에 해당하는 상품을 표로 표시하며, 표에서 입력된 상품을 저장합니다.
// @constraint  새로운 상품은 첫 페이지의 최상단에 표시되므로, 저장한 후 첫 페이지로 이동합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const ProductListSection = () => {
	const queryClient = useQueryClient();

	const [urlParams, setUrlParams] = useQueryStates(urlParsers);
	const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);

	const responseProductListSuspense = useProductListSuspense(
		{page: urlParams.page},
		{query: {select: (response) => ({items: response.data.items})}},
	);

	const mutationProductSave = useProductSave({
		mutation: {
			onSuccess: (_data, _variables, _onMutateResult, _context) => {
				void queryClient.invalidateQueries({queryKey: productListQueryKey()});

				startTransition(() => {
					void setUrlParams({page: 1});
				});
			},
			onError: (error, _variables, _onMutateResult, _context) => {
				setSaveErrorMessage(formatSubmitErrorMessage(error));
			},
		},
	});

	const handleProductSave: TableProps["onSave"] = (formValues) => {
		if (mutationProductSave.isPending) return;

		mutationProductSave.mutate({data: buildProductSaveRequest(formValues)});
	};

	return (
		<Fragment>
			{saveErrorMessage !== null && <p className={clsx("productListSection__error")}>{saveErrorMessage}</p>}
			<Table rows={responseProductListSuspense.data.items} onSave={handleProductSave} />
		</Fragment>
	);
};
