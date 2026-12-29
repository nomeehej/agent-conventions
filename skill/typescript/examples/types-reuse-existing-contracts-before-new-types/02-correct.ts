// UserRecord { id: string; name: string; email: string }가 이미 있는 계약입니다.

export const sendInvites = (recipients: UserRecord[]): Promise<void> => client.post("/invites", recipients);
