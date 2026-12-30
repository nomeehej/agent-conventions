interface UserLabels {
	getRoleLabel: (role: UserRole) => string;
	getActiveLabel: (isActive: boolean) => string;
}

// [!code ++]
const getRoleLabel: UserLabels["getRoleLabel"] = (role) => role === "admin" ? "관리자" : "직원";
