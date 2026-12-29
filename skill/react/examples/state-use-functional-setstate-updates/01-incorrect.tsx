useEffect(function watchUserJoined() {
	return subscribeToUserJoined((joinedUserId) => {
// [!code error]
		setSelectedUserIds([...selectedUserIds, joinedUserId]);
	});
}, []);
