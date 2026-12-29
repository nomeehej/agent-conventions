// -----------------------------------------------------------------------------------------------------------------------------------------
// 상태 필터의 변경 처리
//
// @desc     상품 목록을 미리 조회한 후, 선택된 상태에 따라 목록의 필터를 변경합니다.
// @caution  행 12,000개에서 필터의 변경 시간이 320ms로 측정되어, 트랜지션을 제거하면 클릭의 반응이 지연됩니다.
// @caution  await 이후의 갱신은 트랜지션에 포함되지 않으므로, startTransition을 다시 호출합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const handleStatusFilterChange = (nextStatus: ProductStatusFilter) => {
	startTransition(async () => {
		await queryClient.prefetchQuery(productListQueryOptions());

		startTransition(() => {
			setStatusFilter(nextStatus);
		});
	});
};
