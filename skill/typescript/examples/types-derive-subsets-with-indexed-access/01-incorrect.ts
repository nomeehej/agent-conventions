// UserPreview가 따라가는 원본 계약입니다.
interface UserRecord {
	readonly id: string;
	name?: string;
	email: string;
}

// [!code error]
type UserPreview = Pick<UserRecord, "id" | "name">;
