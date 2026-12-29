// util/session/assert-logged-in.ts

// ----------------------------------------------------------------------------------------
// 로그인 상태 확인
//
// 화면 이동은 호출부가 정합니다.
// ----------------------------------------------------------------------------------------
export const assertLoggedIn = (session: Session): void => {
	if (!session.userId) {
		throw new NotLoggedInError();
	}
};
