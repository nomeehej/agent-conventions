// [!code error]
// util/profile/build-profile-save-request.ts

// -----------------------------------------------------------------------------------------------------------------------------------------
// 프로필 저장 요청 생성
//
// @desc        양식에 입력된 값으로 프로필 저장 요청을 생성하여 반환합니다.
// @constraint  앞뒤에 공백이 있는 displayName은 서버에서 거부됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildProfileSaveRequest = (values: ProfileFormValues) => {
	return {body: {displayName: values.displayName.trim()}};
};
