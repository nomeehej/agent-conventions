useEffect(() => {
// [!code error]
	// 콜백이 등록 시점의 selectedUserIds를 계속 참조한다.
// [!code error]
	// 나중에 도착한 참여자가 옛 목록에 더해진다. 그사이 선택한 항목은 지워진다.
	return subscribeToUserJoined((joinedUserId) => {
// [!code error]
		setSelectedUserIds([...selectedUserIds, joinedUserId]);
	});
}, []);
