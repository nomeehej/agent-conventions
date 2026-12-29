// -----------------------------------------------------------------------------------------------------------------------------------------
// 새 메시지 추적 훅
//
// [!code ++]
// @desc        스크롤이 최하단인 경우, 새로운 메시지가 추가될 때마다 최하단으로 스크롤합니다.
// [!code ++]
// @constraint  스크롤이 최하단이 아닌 경우, 현재의 스크롤 위치를 유지합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const useNewestMessageFollow = (listRef: RefObject<HTMLElement | null>, messageCount: number) => {
	const isAtBottomRef = useRef(true);

	const handleListScroll = () => {
		const list = listRef.current;
		if (list === null) return;

		isAtBottomRef.current = list.scrollTop + list.clientHeight >= list.scrollHeight;
	};

	useEffect(function scrollToNewestMessage() {
		if (messageCount > 0 && isAtBottomRef.current) listRef.current?.scrollTo({top: listRef.current.scrollHeight});
	}, [listRef, messageCount]);

	return handleListScroll;
};
