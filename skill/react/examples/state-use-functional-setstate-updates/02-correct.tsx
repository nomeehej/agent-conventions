useEffect(function watchUserJoined() {
	return subscribeToUserJoined((joinedUserId) => {
// [!code ++]
		setSelectedUserIds((currentUserIds) => [...currentUserIds, joinedUserId]);
	});
}, []);
