// util/session/assert-logged-in.ts

export const assertLoggedIn = (session: Session): void => {
	if (!session.userId) throw new NotLoggedInError();
};
