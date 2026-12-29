// -----------------------------------------------------------------------------------------------------------------------------------------
// 새 메시지 추적 훅
//
// [!code error]
// @desc        유저가 바닥을 보고 있으면 새 메시지를 따라가 줍니다.
// [!code error]
// @constraint  위쪽을 읽는 유저는 방해하지 않습니다.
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
