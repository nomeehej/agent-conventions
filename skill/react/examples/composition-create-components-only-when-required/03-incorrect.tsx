// page/products/product-list-section.tsx
export const ProductListSection = () => {
	const queryClient = useQueryClient();

	const [removeErrorMessage, setRemoveErrorMessage] = useState<string | null>(null);

	const responseProductListSuspense = useProductListSuspense();
	// [!code error]
	const mutationProductRemove = useProductRemove({
		mutation: {
			onSuccess: (_data, _variables, _onMutateResult, _context) => {
				void queryClient.invalidateQueries({queryKey: productListQueryKey()});
				void queryClient.invalidateQueries({queryKey: productSummaryQueryKey()});
			},
			onError: (error, _variables, _onMutateResult, _context) => {
				setRemoveErrorMessage(formatSubmitErrorMessage(error));
			},
		},
	});

	const handleDeleteButtonClick = (productId: string) => () => {
		if (mutationProductRemove.isPending) return;

		mutationProductRemove.mutate({params: {productId}});
	};

	return (
		<Fragment>
			{removeErrorMessage !== null && <p className={clsx("productListSection__error")}>{removeErrorMessage}</p>}
			<ul className={clsx("productListSection__root")}>
				{responseProductListSuspense.data.items.map((product) => (
					<li key={product.id} className={clsx("productListSection__item")}>
						{product.name}
						{/* [!code error] */}
						{product.status === "draft" && (
							<Button disabled={mutationProductRemove.isPending} onClick={handleDeleteButtonClick(product.id)}>
								삭제
							</Button>
						)}
					</li>
				))}
			</ul>
		</Fragment>
	);
};
