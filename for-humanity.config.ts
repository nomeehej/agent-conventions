import type {SiteConfig} from "for-humanity";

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

	// for-humanity 저장소의 개발 서버가 쓰는 4321과 함께 띄울 수 있습니다.
	port: 4322,
	status: [],
} satisfies SiteConfig;
