// ----------------------------------------------------------------------------------------
// 설계 자료 모델
//
// data/*.json의 모양이다. 글은 한 줄에 사실 하나인 문자열이고 배열로 늘린다.
// 문단이 필요한 값만 인라인 Markdown(`code`, **굵게**)을 쓴다.
// 문자열 안의 `[[...]]`는 id 참조다. 질의 `[[B4]]`, 시나리오 `[[CPL-012]]`는 id만 쓰고
// 나머지는 `[[role:admin]]`, `[[shared:formatDate]]`, `[[term:status]]`, `[[limit:widths]]`로 쓴다.
// 뒤에 `|표시 글`을 붙이면 보이는 글을 바꾼다.
// ----------------------------------------------------------------------------------------
export type Mark = "assumed" | "open";

// ----------------------------------------------------------------------------------------
// 값 한 줄
//
//   status
//      assumed는 답이 오기 전에 쓰는 임시 값이고 open은 값이 없는 미정이다. 표시 수는 이 값으로 센다.
//
//   question
//      표시가 기다리는 열린 질의 id다. 질의 없이 BE만 기다리면 waits를 쓴다.
//
//   basis
//      이 값의 근거가 된 풀린 질의 id다.
// ----------------------------------------------------------------------------------------
export interface LineObject {
	label?: string;
	text?: string;
	status?: Mark;
	question?: string;
	waits?: string;
	basis?: string;
}

export type Line = string | LineObject;
export type FigmaNode = string | {node: string; note?: string};

export interface Part {
	n: number;
	id: string;
	name: string;
	rules: Line[];
	figma: FigmaNode[];
}

// ----------------------------------------------------------------------------------------
// 흐름도
//
// nodes는 id와 이름이고 edges는 화살표다. 순환은 막는다.
// ----------------------------------------------------------------------------------------
export interface Flow {
	nodes: Record<string, string>;
	edges: {from: string; to: string; label?: string}[];
}

export interface StateText {
	text: string[];
	check?: string[];
}

export interface Region {
	id: string;
	name: string;
	gist: string;
	intro: string[];
	image: string;
	imageAlt: string;
	parts: Part[];
	flow?: Flow;
	states?: {notes: string[]; loading: StateText; empty: StateText; failure: StateText};
	copy?: {where: string; text: string}[];
}

export interface Option {
	id: string;
	answer: string;
	change: string;
	recommended?: true;
}

export type Evidence = {material: string; at?: string} | {question: string} | {node: string; text: string} | {change: string};

// ----------------------------------------------------------------------------------------
// 질의 카드
//
//   to
//      답하는 쪽이다. 기획, BE, 사용자, 개발 가운데 하나다.
//
//   blocks
//      막는 계획 단계 번호다. 빈 배열이 막지 않음이다. 막지 않는 열린 질의는 fallback이 있어야 한다.
//
//   fallback
//      답이 오기 전에 쓰는 선택지 id다.
// ----------------------------------------------------------------------------------------
export interface Question {
	id: string;
	title: string;
	state: "open" | "resolved";
	to: string;
	blocks?: number[];
	where?: {region: string; part: string} | {text: string};
	image?: string;
	options?: Option[];
	now?: string;
	why?: string;
	evidence?: Evidence[];
	fallback?: string;
	how?: "recommended" | "dev";
	date?: string;
	asked?: string;
	answer?: string;
}

export interface Api {
	id: string;
	method: string;
	path: string;
	hook: string;
	region: string;
	use: string;
	caller: string;
	query?: {key: string; from?: string; fixed?: string; required?: true}[];
	status?: Mark;
	waits?: string;
	notes?: string[];
	body?: {key: string; from: string; values: string[]}[];
	ok?: string;
	fail?: {code: string; name: string; when: string}[];
	fallback?: string;
}

export interface PlanStage {
	n: number;
	work: string;
	ids: string;
	check: string;
	status: "ready" | "waiting" | "blocked";
	on?: string;
	after?: number[];
}

export interface ScenarioGroup {
	group: string;
	name: string;
	file: string;
	layer: string;
	items: {id: string; at: string; text: string; tags: string[]}[];
}

export interface Screen {
	id: string;
	name: string;
	label: string;
	stage: string;
	created: string;
	revised: string;
	converted?: false;
	questions: Question[];
	asOf?: string[];
	summary?: string[];
	scope?: {in: Line[]; out: string[]; done: Line[]};
	regions?: Region[];
	validation?: "none";
	responsive?: "none";
	permissions?: {
		gist: string[];
		roles: {role: string; sees: string[]; can: string[]}[];
		denied: {id: string; region: string; who: string[]; then: string[]; text?: string}[];
	};
	api?: Api[];
	fields?: {name: string; shape: string; seen: string; notes?: string[]; followup?: string}[];
	mock?: {files: {api: string; res: string; file: string}[]; cases: {name: string; api: string; override: string; check: string}[]};
	errors?: {
		notes: string[];
		rows: {api: string; code: string; name?: string; do: string[]; text?: string; textOf?: string; check: string}[];
	};
	state?: {keys: {key: string; default: string; by: string[]}[]; notes: string[]};
	rules?: {name: string; detail: Line[]; code: string}[];
	reuse?: {need: string; use: string[]; region: string}[];
	tree?: {root: string; files: {name: string; note: string}[]};
	plan?: PlanStage[];
	followups?: {id: string; topic: string; notes: string[]; verify: string}[];
	scenarios?: ScenarioGroup[];
	compare?: {item: string; note?: string; figma?: string; spec?: string; capture?: string; decision: string}[];
	read?: string[];
	recapture?: string[];
}

export interface Project {
	name: string;
	screens: {id: string; route: string}[];
	materials: {id: string; name: string; title?: string; date: string; file: string; note?: string; commit?: string}[];
	changes: {id: string; name: string; file: string}[];
	roles: {id: string; name: string; does: string}[];
	terms: {id: string; name: string; means: string; code: string; flow?: {from: string; to: string; on: string; who: string}[]}[];
	limits: {id: string; name: string; rule: string; scope: string; from: string; at: string}[];
	shared: {id: string; group: string; name: string; rule: string; code: string}[];
	questions: Question[];
}

export interface Data {
	project: Project;
	screens: Screen[];
}
