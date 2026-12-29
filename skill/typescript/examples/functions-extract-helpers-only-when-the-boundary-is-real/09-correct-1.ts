// page/profile/_function/build-profile-save-request.ts

export const buildProfileSaveRequest = (formValues: ProfileFormValues) => ({
		// 서버가 앞뒤 공백이 붙은 값을 거부합니다.
		displayName: formValues.displayName.trim(),
	});
