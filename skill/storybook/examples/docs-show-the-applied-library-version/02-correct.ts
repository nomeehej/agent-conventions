// .storybook/manager.ts
import {addons} from "storybook/manager-api";
import {create} from "storybook/theming/create";

// -----------------------------------------------------------------------------------------------------------------------------------------
// Storybook 관리 화면의 설정
//
// brandTitle  코드에 반영된 Figma 라이브러리의 버전을 포함합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
addons.setConfig({
	// [!code ++]
	theme: create({base: "light", brandTitle: "관리자 콘솔 DS 1.1.0"}),
});
