// [!code ++]
const queryClient = useQueryClient();

// [!code ++]
const mutationProductSave = useProductSave({
	mutation: {
		onSuccess: (_data, _variables, _onMutateResult, _context) => {
			// 저장은 목록과 요약 집계를 함께 바꿉니다.
// [!code ++]
			void queryClient.invalidateQueries({queryKey: productListQueryKey()});
// [!code ++]
			void queryClient.invalidateQueries({queryKey: productSummaryQueryKey()});
		},
	},
});
