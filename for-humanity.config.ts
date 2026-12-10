import type {SiteConfig} from "for-humanity";

export default {
	url: "https://agent-conventions.nomeehej.dev",
	content: {root: "content", public: "public", private: "private"},
	title: "agent conventions",
	description:
		"Personal coding conventions for AI-assisted development, with structured skills, examples and research for React, TypeScript, CSS, Testing, Figma, Storybook and Blueprint.",
	lang: "ko",
	statusImage: "asset/status.svg",
	cursorFace: true,
	navigation: ["Coding", "Tool", "Research", "Development"],

	// for-humanity 저장소 개발 서버 4321과 동시 실행
	port: 4322,
	status: [],

	// blueprint 견본의 질의 번호 링크
	refs: [
		{prefix: "Q", color: "blue"},
		{prefix: "B", color: "violet"},
		{prefix: "D", color: "gray"},
		{prefix: "R", color: "amber"},
	],
} satisfies SiteConfig;
