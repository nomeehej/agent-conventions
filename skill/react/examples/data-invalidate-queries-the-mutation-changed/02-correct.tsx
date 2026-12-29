// [!code ++]
const queryClient = useQueryClient();

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 저장 요청
//
// @caution  상품을 저장하면 요약 집계도 변경되므로, 목록과 요약의 쿼리를 함께 무효화합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
// [!code ++]
const mutationProductSave = useProductSave({
	mutation: {
		onSuccess: (_data, _variables, _onMutateResult, _context) => {
// [!code ++]
			void queryClient.invalidateQueries({queryKey: productListQueryKey()});
// [!code ++]
			void queryClient.invalidateQueries({queryKey: productSummaryQueryKey()});
		},
	},
});
