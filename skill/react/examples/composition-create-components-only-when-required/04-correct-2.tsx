// page/products/delete-product-button.tsx
export interface DeleteProductButtonProps {
	productId: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 삭제 버튼
//
// @desc     상품을 삭제하며, 삭제에 실패한 경우 버튼의 아래에 오류 문구를 표시합니다.
// @caution  상품을 삭제하면 요약 집계도 변경되므로, 목록과 요약의 쿼리를 함께 무효화합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const DeleteProductButton = (props: DeleteProductButtonProps) => {
	const queryClient = useQueryClient();

	const [removeErrorMessage, setRemoveErrorMessage] = useState<string | null>(null);

	// [!code ++]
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
