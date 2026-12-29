// -----------------------------------------------------------------------------------------------------------------------------------------
// 페이지 이탈 경고 훅
//
// [!code ++]
// @desc     저장하지 않은 변경이 있는 경우, 브라우저 탭이 닫히기 전에 확인 창을 표시합니다.
// [!code ++]
// @caution  앱 안에서 페이지를 이동하는 경우에는 확인 창이 표시되지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const useLeaveWarning = (hasUnsavedChange: boolean) => {
	useEffect(function warnBeforeUnload() {
		if (!hasUnsavedChange) return;

		const handleBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
		window.addEventListener("beforeunload", handleBeforeUnload);

		return () => window.removeEventListener("beforeunload", handleBeforeUnload);
	}, [hasUnsavedChange]);
};
