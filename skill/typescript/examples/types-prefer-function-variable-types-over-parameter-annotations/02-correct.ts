// 이미 있는 계약입니다.
interface UserFormatters {
	toRoleLabel: (role: UserRole) => string;
	toActiveLabel: (isActive: boolean) => string;
}

// [!code ++]
const toRoleLabel: UserFormatters["toRoleLabel"] = (role) => role === "admin" ? "관리자" : "직원";
