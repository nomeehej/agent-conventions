// UserRecord { id: string; name: string; email: string }가 이미 있는 계약입니다.
// 필드 이름, 타입, 선택 여부가 그대로입니다. 그래도 새 타입을 선언합니다.
interface InviteRecipient {
	id: string;
	name: string;
	email: string;
}

export const sendInvites = (recipients: InviteRecipient[]): Promise<void> => {
	// …
};
