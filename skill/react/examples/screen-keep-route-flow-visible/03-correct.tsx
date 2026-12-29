// page/products/product-list-section.tsx
export const ProductListSection = () => {
	const [urlParams, setUrlParams] = useQueryStates(urlParsers);
	const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);

	const responseProductListSuspense = useProductListSuspense(
		{page: urlParams.page},
		{query: {select: (response) => ({items: response.data.items})}},
	);

	const queryClient = useQueryClient();

	const mutationProductSave = useProductSave({
		mutation: {
			onSuccess: (_data, _variables, _onMutateResult, _context) => {
				void queryClient.invalidateQueries({queryKey: productListQueryKey()});

				// 새 상품은 첫 페이지 맨 앞에 옵니다.
				startTransition(() => {
					void setUrlParams({page: 1});
				});
			},
			onError: (error, _variables, _onMutateResult, _context) => {
				setSaveErrorMessage(toSubmitErrorMessage(error));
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
