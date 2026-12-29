const [isPending, startTransition] = useTransition();

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상태 필터의 변경 처리
//
// @desc     선택된 상태에 따라 상품 목록의 필터를 변경합니다.
// @caution  행 12,000개에서 필터의 변경 시간이 320ms로 측정되어, 트랜지션을 제거하면 클릭의 반응이 지연됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const handleStatusFilterChange = (nextStatus: ProductStatusFilter) => {
	startTransition(() => {
		setStatusFilter(nextStatus);
	});
};

return <FilterBar isBusy={isPending} onStatusChange={handleStatusFilterChange} />;
