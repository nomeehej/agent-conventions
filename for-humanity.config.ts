import type {SiteConfig} from "for-humanity";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 문서 사이트의 설정
//
// navigation  앞의 두 이름은 `src/site.ts`의 navigationGroups와 순서까지 같아야 합니다.
// port        for-humanity 저장소의 개발 서버가 사용하는 4321과 겹치지 않는 번호입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export default {
	url: "https://agent-conventions.nomeehej.dev",
	content: {root: "content", public: "public", private: "private"},
	title: "agent conventions",
	description:
		"Personal coding conventions for AI-assisted development, with structured skills, examples and research for React, TypeScript, CSS, Comment, Testing, Server, Figma, Storybook and Blueprint.",
	lang: "ko",
	statusImage: "asset/status.svg",
	cursorFace: true,
	navigation: ["Coding", "Tool", "Research", "Development"],

	port: 4322,
	status: [],
} satisfies SiteConfig;
