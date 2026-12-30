interface UserLabels {
	getRoleLabel: (role: UserRole) => string;
	getActiveLabel: (isActive: boolean) => string;
}

// [!code error]
const getRoleLabel = (role: UserRole): string => {
	return role === "admin" ? "관리자" : "직원";
};
