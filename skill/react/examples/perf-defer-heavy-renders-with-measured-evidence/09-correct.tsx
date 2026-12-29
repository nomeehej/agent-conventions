const [isPending, startTransition] = useTransition();
const [urlParams, setUrlParams] = useQueryStates(urlParsers);

const responseProductListSuspense = useProductListSuspense({page: urlParams.page});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 다음 페이지 버튼의 클릭 처리
//
// @desc     URL의 페이지 번호를 다음 페이지로 변경합니다.
// @caution  트랜지션을 제거하면, 다음 페이지를 조회하는 동안 표시 중인 목록이 로딩 화면으로 교체됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const handleNextPageButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
// [!code ++]
	startTransition(() => {
// [!code ++]
		void setUrlParams({page: urlParams.page + 1});
// [!code ++]
	});
};

<Button disabled={isPending} onClick={handleNextPageButtonClick}>다음</Button>;
