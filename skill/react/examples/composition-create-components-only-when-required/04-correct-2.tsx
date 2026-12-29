// page/products/delete-product-button.tsx
export interface DeleteProductButtonProps {
	productId: string;
}

export const DeleteProductButton = (props: DeleteProductButtonProps) => {
	const [removeErrorMessage, setRemoveErrorMessage] = useState<string | null>(null);
	const queryClient = useQueryClient();

	// [!code ++]
	const mutationProductRemove = useProductRemove({
		mutation: {
			onSuccess: (_data, _variables, _onMutateResult, _context) => {
				// 삭제가 요약 집계도 바꾸므로 목록과 함께 무효화합니다.
				void queryClient.invalidateQueries({queryKey: productListQueryKey()});
				void queryClient.invalidateQueries({queryKey: productSummaryQueryKey()});
			},
			onError: (error, _variables, _onMutateResult, _context) => {
				setRemoveErrorMessage(toSubmitErrorMessage(error));
			},
		},
	});

	const handleDeleteButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		if (mutationProductRemove.isPending) return;

		mutationProductRemove.mutate({params: {productId: props.productId}});
	};

	return (
		<Fragment>
			<Button disabled={mutationProductRemove.isPending} onClick={handleDeleteButtonClick}>
				삭제
			</Button>
			{removeErrorMessage !== null && <p className={clsx("deleteProductButton__error")}>{removeErrorMessage}</p>}
		</Fragment>
	);
};
