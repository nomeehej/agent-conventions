// UserRecord { id: string; name: string; email: string }가 이미 있는 계약입니다.

// 아직 id가 없고 name이 빌 수 있어 UserRecord와 다릅니다. name이 비면 이메일을 표시합니다.
interface InviteDraft {
	email: UserRecord["email"];
	name?: UserRecord["name"];
}

export const sendInvite = (draft: InviteDraft): Promise<void> => client.post("/invites", draft);
