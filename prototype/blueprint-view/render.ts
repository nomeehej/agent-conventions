import {type Html, type Hole, html, join, raw} from "./html.js";
import type {Api, Data, Flow, Region, Screen} from "./model.js";
import {
	type Assets,
	type X,
	apiLabel,
	apiMark,
	areaName,
	card,
	figmaChip,
	indexData,
	inline,
	lineList,
	markChip,
	marksOf,
	materialChip,
	materialOf,
	plainList,
	questionChip,
	renderPopovers,
	rich,
	roleChip,
	scenarioChip,
	sectionNames,
	stageNames,
	table,
	trigger,
} from "./render-parts.js";

interface TocGroup {
	view: string;
	label: string;
	entries: {id: string; label: string}[];
}

const viewNames: [string, string][] = [
	["screen", "화면"],
	["questions", "질의"],
	["impl", "구현"],
	["plan", "계획"],
	["test", "검사"],
	["evidence", "근거"],
];
const dash = html`<span class="muted">—</span>`;
const off = raw(' hidden="until-found"');
const firstScopeId = (x: X): string =>
	x.data.screens.find((screen) => screen.converted !== false)?.id ?? x.data.screens[0]?.id ?? "project";
const hideUnlessFirst = (x: X, id: string): Html | false => id !== firstScopeId(x) && off;
const askers = ["기획", "BE", "사용자", "개발"];
const statusNames: Record<string, string> = {ready: "시작 가능", waiting: "대기", blocked: "막힘"};

const section = (id: string, title: string, body: Hole, intro?: Hole): Html =>
	html`<section class="sec" id="${id}" data-spy><h3 class="sec-title">${title}</h3>${intro && html`<div class="sec-intro">${intro}</div>`}${body}</section>`;

const expandButton = (selector: string): Html => html`<button type="button" class="btn" data-expand="${selector}">모두 펼치기</button>`;

// ----------------------------------------------------------------------------------------
// 흐름도
//
// edges를 트리로 펼쳐 상자와 화살표로 그린다. 두 갈래가 다시 만나는 노드는 갈래마다 그린다.
// ----------------------------------------------------------------------------------------
const flowTree = (flow: Flow): Html => {
	const targets = new Set(flow.edges.map((edge) => edge.to));
	const roots = Object.keys(flow.nodes).filter((id) => !targets.has(id));
	const node = (id: string): Html => {
		const kids = flow.edges.filter((edge) => edge.from === id);

		return html`<div class="fl"><span class="fl-box">${flow.nodes[id]}</span>${kids.length > 0 && html`<div class="fl-kids">${kids.map((edge) => html`<div class="fl-br"><span class="fl-arrow">${edge.label && html`<i>${edge.label}</i>`}</span>${node(edge.to)}</div>`)}</div>`}</div>`;
	};

	return html`<div class="flow">${roots.map(node)}</div>`;
};

const figure = (x: X, screen: Screen, region: Region): Html => html`<figure class="fig">
<input type="checkbox" id="zoom-${region.id}" class="sr" aria-label="${region.imageAlt} 확대">
<label for="zoom-${region.id}" class="zoom"><span class="scroller"><img src="${x.assets.images[`${screen.id}/${region.image}`]}" alt="${region.imageAlt}. 번호 ${region.parts.map((part) => part.n).join(", ")}번 표시"></span></label>
<figcaption>${region.imageAlt}. 누르면 확대합니다.</figcaption></figure>`;

const apiExpect = (api: Api): Html => html`<dl class="kv-list">
<dt>호출</dt><dd>${apiLabel(api)}</dd>
<dt>용도</dt><dd>${api.use}</dd>
${
	api.body &&
	html`<dt>본문</dt><dd><ul class="plain">${api.body.map(
		(item) =>
			html`<li><code>${item.key}</code> = ${join(
				item.values.map((value) => html`<code>${value}</code>`),
				" 또는 ",
			)}</li>`,
	)}</ul></dd>`
}
${api.ok && html`<dt>응답</dt><dd>${api.ok}</dd>`}
${api.fail && html`<dt>실패</dt><dd><ul class="plain">${api.fail.map((item) => html`<li>${item.when} ${item.code} <code>${item.name}</code></li>`)}</ul></dd>`}
${api.notes && html`<dt>상태</dt><dd>${api.notes.join(". ")}</dd>`}
${api.fallback && html`<dt>그동안</dt><dd>${api.fallback}</dd>`}</dl>`;

const apiChip = (x: X, api: Api): Html | false =>
	apiMark(x, api, () => ({
		title: html`가정 ${api.waits} 대기`,
		body: html`<p>BE가 확정하기 전까지 FE 제안을 씁니다.</p>${apiExpect(api)}`,
	}));

// ----------------------------------------------------------------------------------------
// 화면 보기
//
// 구역마다 왼쪽에 표시를 그린 그림과 흐름, 오른쪽에 같은 번호의 부품을 둔다.
// ----------------------------------------------------------------------------------------
const regionBlock = (x: X, screen: Screen, region: Region, index: number): Html => {
	const apis = (screen.api ?? []).filter((api) => api.region === region.id);
	const states = region.states;
	const stateCard = (title: string, state: {text: string[]; check?: string[]} | undefined): Html | false =>
		state
			? html`<div class="statecard"><h4>${title}</h4>${plainList(x, state.text)}${
					state.check &&
					html`<p>${join(
						state.check.map((id) => scenarioChip(x, id)),
						" ",
					)}</p>`
				}</div>`
			: false;

	return html`<section class="region sec" id="sec-${region.id}" data-spy>
<header class="region-head"><p class="eyebrow">구역 ${index + 1}</p><h3 class="sec-title">${region.name}</h3><p class="gist">${region.gist}</p></header>
<div class="intro">${plainList(x, region.intro, "intro-list")}</div>
<div class="rbody">
<div class="rleft">${figure(x, screen, region)}${region.flow && html`<div class="flowbox"><h4>흐름</h4>${flowTree(region.flow)}</div>`}</div>
<ol class="parts">${region.parts.map((part) => {
		const marked = marksOf(part.rules).length > 0;

		return html`<li class="part${marked ? " marked" : ""}" id="part-${region.id}-${part.id}"><span class="badge" aria-label="표시 ${part.n}번">${part.n}</span>
<div class="part-body"><h4>${part.name}</h4>${lineList(x, part.rules)}
<p class="figma-row">${part.figma.map((figma) => (typeof figma === "string" ? figmaChip(x, figma, "figma-list") : figmaChip(x, figma.node, "figma-list", figma.note)))}</p></div></li>`;
	})}</ol></div>
${apis.length > 0 && html`<div class="subsec"><h4>쓰는 API</h4><ul class="apilines">${apis.map((api) => html`<li>${apiLabel(api)} ${apiChip(x, api)}<span class="muted">훅 <code>${api.hook}</code>. ${api.use}</span></li>`)}</ul></div>`}
${states && html`<div class="subsec"><h4>대기, 빈 값, 실패</h4>${plainList(x, states.notes, "intro-list")}<div class="states">${stateCard("대기", states.loading)}${stateCard("빈 값", states.empty)}${stateCard("실패", states.failure)}</div></div>`}
${region.copy && html`<div class="subsec"><h4>화면 글</h4><dl class="copy">${region.copy.map((row) => html`<dt>${row.where}</dt><dd><q>${row.text}</q></dd>`)}</dl></div>`}
</section>`;
};

const permissionsBlock = (x: X, screen: Screen): Html | false => {
	const {permissions} = screen;
	if (!permissions) return false;
	const roleOf = (id: string) => x.data.project.roles.find((role) => role.id === id);

	return section(
		"sec-permissions",
		"권한",
		html`<div class="roles">${permissions.roles.map(
			(row) => html`<article class="rolecard"><h4>${roleOf(row.role)?.name} ${roleChip(x, row.role)}</h4>
<p class="rl">보는 것</p>${plainList(x, row.sees)}<p class="rl">할 수 있는 것</p>${plainList(x, row.can)}</article>`,
		)}</div>
<h4 class="subtitle">권한이 없을 때</h4>
<ul class="denied">${permissions.denied.map(
			(row) => html`<li><span class="d-region">${areaName(screen, row.region)}</span>
<span class="d-who">${row.who.map((who) => (who === "none" ? html`<span class="chip">역할 없음</span>` : roleChip(x, who)))}</span>
<span class="d-then">${plainList(x, row.then, "plain tight")}${row.text && html`<q class="d-text">${row.text}</q>`}</span></li>`,
		)}</ul>`,
		plainList(x, permissions.gist, "intro-list"),
	);
};

const quietLines = (screen: Screen): Html => {
	const rows: [string, string | undefined][] = [
		["입력 검증", screen.validation],
		["반응형", screen.responsive],
	];

	return html`<ul class="quiet">${rows.map(([name, value]) => html`<li>${name}: ${value === "none" ? "해당 없음" : "아직 쓰지 않음"}</li>`)}</ul>`;
};

const screenPanel = (x: X, screen: Screen): Html => {
	const regions = screen.regions ?? [];

	return html`<section class="panel" data-view="screen" id="v-screen"><h2 class="view-title">화면</h2>
<p class="hint">${regions.length}개 구역, 화면 위에서 아래 순서. 점선 밑줄 글자는 여러 화면이 같이 쓰는 정의이고 누르면 같은 자리에서 열립니다.</p>
${regions.map((region, index) => regionBlock(x, screen, region, index))}
${permissionsBlock(x, screen)}${quietLines(screen)}</section>`;
};

// ----------------------------------------------------------------------------------------
// 질의 보기
//
// 열린 질의는 펼친 채로 위에 두고 풀린 질의만 줄로 접는다.
// ----------------------------------------------------------------------------------------
const questionsPanel = (x: X, screen: Screen): Html => {
	const open = screen.questions.filter((q) => q.state === "open");
	const done = screen.questions.filter((q) => q.state === "resolved");

	return html`<section class="panel" data-view="questions" id="v-questions"${off}><h2 class="view-title">질의</h2>
<section class="sec" id="sec-questions" data-spy><div class="bar-row"><p class="hint">열린 질의 ${open.length}개, 풀린 질의 ${done.length}개. 질의 카드는 이 화면에만 속합니다.</p>${expandButton("#v-questions")}</div>
<h3 class="sec-title">열린 질의 <span class="count">${open.length}</span></h3>
<div class="cards">${open.map((q) => card(x, q, screen))}</div>
<h3 class="sec-title">풀린 질의 <span class="count">${done.length}</span></h3>
<div class="cards">${done.map((q) => card(x, q, screen))}</div></section></section>`;
};

// ----------------------------------------------------------------------------------------
// 구현 보기
// ----------------------------------------------------------------------------------------
const implPanel = (x: X, screen: Screen): Html => {
	const apiById = (id: string): Api | undefined => (screen.api ?? []).find((api) => api.id === id);
	const pathOf = (id: string): Html => {
		const api = apiById(id);

		return api ? html`${apiLabel(api)} ${apiChip(x, api)}` : html`${id}`;
	};
	const denied = (id: string) => screen.permissions?.denied.find((row) => row.id === id);
	const regionOf = (id: string) => screen.regions?.find((region) => region.id === id)?.name ?? id;

	return html`<section class="panel" data-view="impl" id="v-impl"${off}><h2 class="view-title">구현</h2>
${section(
	"sec-api",
	"API",
	html`<div class="apicards">${(screen.api ?? []).map(
		(api) => html`<article class="apicard"><h4>${apiLabel(api)} ${apiChip(x, api)}</h4>
<p class="muted">훅 <code>${api.hook}</code>. 호출부 ${api.caller}. ${regionOf(api.region)}. ${api.use}</p>
${
	api.query &&
	table(
		["쿼리", "출처"],
		api.query.map((item) => [
			html`<code>${item.key}</code>${item.required && html`<span class="req" title="spec 필수">*</span>`}`,
			item.fixed ? `${item.fixed} 고정` : item.from,
		]),
		"stay",
	)
}
${
	api.body &&
	table(
		["본문", "출처", "값"],
		api.body.map((item) => [
			html`<code>${item.key}</code>`,
			item.from,
			join(
				item.values.map((value) => html`<code>${value}</code>`),
				", ",
			),
		]),
		"stay",
	)
}
${api.ok && html`<p>응답 ${api.ok}</p>`}${api.fail && html`<ul class="plain">${api.fail.map((item) => html`<li>${item.when} ${item.code} <code>${item.name}</code></li>`)}</ul>`}
${api.notes && html`<p class="notes">${api.notes.join(". ")}</p>`}</article>`,
	)}</div>
<p class="muted"><span class="req">*</span> spec 필수</p>`,
)}
${section(
	"sec-fields",
	"필드",
	table(
		["필드", "모양", "확인"],
		(screen.fields ?? []).map((field) => [
			rich(field.name),
			rich(field.shape),
			html`${field.seen === "pending" ? html`<span class="chip">캡처 대조 전</span>` : materialChip(x, field.seen)} ${
				field.notes &&
				join(
					field.notes.map((note) => inline(x, note)),
					". ",
				)
			}${field.followup && html` <span class="muted">후속 확인 ${screen.followups?.find((item) => item.id === field.followup)?.topic}</span>`}`,
		]),
	),
)}
${section(
	"sec-mock",
	"Mock",
	html`${table(
		["API", "응답", "파일"],
		(screen.mock?.files ?? []).map((file) => [pathOf(file.api), file.res, html`<code>${file.file}</code>`]),
	)}
<h4 class="subtitle">경우별 덮어쓰기</h4>
${table(
	["경우", "API", "덮어쓰기", "검사"],
	(screen.mock?.cases ?? []).map((row) => [row.name, pathOf(row.api), rich(row.override), scenarioChip(x, row.check)]),
)}`,
)}
${section(
	"sec-errors",
	"오류",
	table(
		["API", "코드", "반응", "글", "검사"],
		(screen.errors?.rows ?? []).map((row) => {
			const source = row.textOf ? denied(row.textOf) : undefined;

			return [
				pathOf(row.api),
				html`<code>${row.code}</code>${row.name && html` <code>${row.name}</code>`}`,
				plainList(x, row.do, "plain tight"),
				row.text ? html`<q>${row.text}</q>` : html`<q>${source?.text}</q> <span class="muted">권한이 없을 때의 글</span>`,
				scenarioChip(x, row.check),
			];
		}),
	),
	plainList(x, screen.errors?.notes ?? [], "intro-list"),
)}
${section(
	"sec-state",
	"상태 키",
	table(
		["키", "기본값", "바꾸는 것"],
		(screen.state?.keys ?? []).map((row) => [
			html`<code>${row.key}</code>`,
			row.default,
			join(
				row.by.map((item) => inline(x, item)),
				", ",
			),
		]),
	),
	plainList(x, screen.state?.notes ?? [], "intro-list"),
)}
${section(
	"sec-rules",
	"규칙",
	table(
		["규칙", "상세", "코드"],
		(screen.rules ?? []).map((row) => [row.name, lineList(x, row.detail, "plain tight"), html`<code>${row.code}</code>`]),
	),
)}
${section(
	"sec-reuse",
	"재사용",
	table(
		["필요", "쓰는 것", "자리"],
		(screen.reuse ?? []).map((row) => [
			row.need,
			join(
				row.use.map((item) => html`<code>${item}</code>`),
				", ",
			),
			regionOf(row.region),
		]),
	),
)}
${screen.tree && section("sec-tree", "파일 구조", html`<pre class="tree"><code>${screen.tree.root}\n${screen.tree.files.map((file, index, all) => `${index === all.length - 1 ? "└── " : "├── "}${file.name.padEnd(Math.max(...all.map((item) => item.name.length)) + 2)}// ${file.note}`).join("\n")}</code></pre>`)}
</section>`;
};

// ----------------------------------------------------------------------------------------
// 계획 보기
// ----------------------------------------------------------------------------------------
const planPanel = (x: X, screen: Screen): Html => {
	const stages = screen.plan ?? [];
	const scope = screen.scope;
	const blocked = stages.filter((stage) => stage.after?.length);
	const unblocking = screen.questions.filter((q) => q.state === "open" && q.blocks?.length === 0 && q.fallback);
	const assumed = (screen.api ?? []).filter((api) => api.status === "assumed");
	const testCount = (prefix: string): number =>
		[...x.tests.values()].filter((test) => test.screen === screen && test.id.startsWith(prefix)).length;

	return html`<section class="panel" data-view="plan" id="v-plan"${off}><h2 class="view-title">계획</h2>
${scope && section("sec-scope", "범위와 완료 조건", html`<div class="scope3"><div><h4>포함</h4>${lineList(x, scope.in, "plain")}</div><div><h4>제외</h4>${plainList(x, scope.out)}</div><div><h4>완료 조건</h4>${lineList(x, scope.done, "plain")}</div></div>`)}
${section(
	"sec-plan",
	"구현 단계",
	html`<ol class="stages">${stages.map(
		(stage) => html`<li class="step ${stage.status}"><span class="badge">${stage.n}</span>
<div class="step-body"><p class="step-work">${rich(stage.work)} <span class="chip s-${stage.status}">${stage.on ? `${stage.on} ${statusNames[stage.status]}` : statusNames[stage.status]}</span></p>
<p class="muted">${stage.after?.length ? `기다리는 것: ${stage.after.join(", ")}단계` : "기다리는 것 없음"}. 시나리오 ${testCount(stage.ids)}건 <code>${stage.ids}</code></p>
<code class="cmd">${stage.check}</code></div></li>`,
	)}</ol>
<p class="blockline">막는 것: ${blocked.map((stage) => `${stage.n}단계 ← ${stage.after?.join(", ")}단계`).join(". ")}.</p>
<p class="blockline">열린 질의 ${join(
		unblocking.map((q) => questionChip(x, q.id)),
		", ",
	)}은 Fallback이 있어 단계를 막지 않습니다.</p>`,
	html`<p class="hint">단계마다 검사 방법을 붙입니다. 기다리는 것은 그 단계가 기다리는 앞 단계나 열린 질의입니다.</p>`,
)}
${section("sec-followups", "후속 확인", html`<ul class="followups">${(screen.followups ?? []).map((item) => html`<li><b>${item.topic}</b> ${item.notes.join(". ")}. ${item.verify}</li>`)}</ul>`)}
${assumed.length > 0 && section("sec-be", "BE에 기대하는 것", html`<div class="apicards">${assumed.map((api) => html`<article class="apicard">${apiExpect(api)}</article>`)}</div>`, html`<p class="hint">spec에 없어 FE가 제안한 값입니다. BE가 확정하면 가정 표시가 사라집니다.</p>`)}
</section>`;
};

// ----------------------------------------------------------------------------------------
// 검사 보기
//
// 시나리오 id는 계획의 단계 묶음 십의 자리와 맞다. 구역과 태그로 거른다.
// ----------------------------------------------------------------------------------------
export const filterSet = (box: string, key: string, legend: string, options: [string, string, number][]): Html =>
	html`<div class="fset" role="radiogroup" aria-label="${legend}" data-key="${key}"><span class="flabel">${legend}</span>${options.map(([value, label, count], index) => html`<label class="fchip"><input type="radio" name="${box}-${key}" value="${value}"${index === 0 ? raw(" checked") : ""}><span>${label} <i>${count}</i></span></label>`)}</div>`;

const testPanel = (screen: Screen): Html => {
	const all = (screen.scenarios ?? []).flatMap((group) => group.items);
	const areas = [...new Set(all.map((item) => item.at))];
	const tags = [...new Set(all.flatMap((item) => item.tags))];
	const stage = (id: string) => (screen.plan ?? []).find((candidate) => id.startsWith(candidate.ids))?.n;

	return html`<section class="panel" data-view="test" id="v-test"${off}><h2 class="view-title">검사</h2>
${section(
	"sec-scenarios",
	"시나리오",
	html`<div class="filterbox" data-filter="tests">
<div class="filters">${filterSet("t", "at", "구역", [["", "전체", all.length], ...areas.map((at): [string, string, number] => [at, areaName(screen, at), all.filter((item) => item.at === at).length])])}${filterSet("t", "tags", "태그", [["", "전체", all.length], ...tags.map((tag): [string, string, number] => [tag, tag, all.filter((item) => item.tags.includes(tag)).length])])}</div>
<p class="fcount" aria-live="polite"><span data-count></span>의 시나리오</p>
${(screen.scenarios ?? []).map(
	(
		group,
	) => html`<div class="group" data-group><h4>${group.group} ${group.name} <span class="chip">${group.layer}</span></h4><p class="muted"><code>${group.file}</code></p>
<div class="tablewrap"><table class="grid"><thead><tr><th scope="col">ID</th><th scope="col">구역</th><th scope="col">시나리오</th><th scope="col">태그</th><th scope="col">단계</th></tr></thead><tbody>${group.items.map(
		(item) =>
			html`<tr data-item data-at="${item.at}" data-tags="${item.tags.join(" ")}"><td data-label="ID"><code>${item.id}</code></td><td data-label="구역">${areaName(screen, item.at)}</td><td data-label="시나리오">${item.text}</td><td data-label="태그">${join(
				item.tags.map((tag) => html`<span class="chip tag-${tag}">${tag}</span>`),
				" ",
			)}</td><td data-label="단계">${stage(item.id)}단계</td></tr>`,
	)}</tbody></table></div></div>`,
)}
<p class="empty" data-empty hidden>조건에 맞는 시나리오가 없습니다.</p></div>`,
	html`<p class="hint">구현 전에 적는 완료 기준입니다. 테스트 제목은 <code>[ID] 문장</code> 그대로 씁니다. ID의 십의 자리는 계획 단계 묶음입니다.</p>`,
)}</section>`;
};

// ----------------------------------------------------------------------------------------
// 근거 보기
// ----------------------------------------------------------------------------------------
const evidencePanel = (x: X, screen: Screen): Html => {
	const frame = (screen.read ?? []).find((id) => id.startsWith("figma-")) ?? "";
	const frameUri = `data:image/svg+xml;base64,${Buffer.from(x.assets.frames[frame] ?? "").toString("base64")}`;

	return html`<section class="panel" data-view="evidence" id="v-evidence"${off}><h2 class="view-title">근거</h2>
${section(
	"sec-compare",
	"근거 자료 대조",
	table(
		["항목", "전달문", "Figma 12-08", "spec 12-01", "캡처 12-03", "결정"],
		(screen.compare ?? []).map((row) => [
			html`<b>${row.item}</b>`,
			row.note ? rich(row.note) : dash,
			row.figma ? rich(row.figma) : dash,
			row.spec ? rich(row.spec) : dash,
			row.capture ? rich(row.capture) : dash,
			inline(x, row.decision),
		]),
		"compare",
	),
	html`<p class="hint">근거 자료마다 값이 다르면 이 표로 정합니다.</p>`,
)}
${section(
	"sec-read",
	"읽은 근거 자료",
	html`<ul class="materials">${(screen.read ?? []).map((id) => {
		const material = materialOf(x, id);

		return html`<li>${materialChip(x, id)} <b>${material.title ?? material.name}</b> <code>materials/${material.file}</code> ${material.commit && html`<span class="muted">커밋 <code>${material.commit}</code></span>`} ${material.note && html`<span class="muted">${material.note}</span>`}</li>`;
	})}</ul>`,
)}
${section("sec-figma", "Figma 대체 그림", html`<img class="frame" src="${frameUri}" alt="${materialOf(x, frame).title} 프레임 전체"><p class="muted">노드 칩을 누르면 이 그림에서 그 노드를 빨간 테두리로 보여 줍니다.</p>`)}
${section("sec-recapture", "그림 다시 만들기", html`<details class="plaindetails"><summary>명령 ${screen.recapture?.length}개 보기</summary><pre class="cmdblock"><code>${(screen.recapture ?? []).join("\n")}</code></pre></details>`)}
</section>`;
};

const tocFor = (screen: Screen): TocGroup[] => {
	const regions = (screen.regions ?? []).map((region) => ({id: `sec-${region.id}`, label: region.name}));

	return [
		{view: "screen", label: "화면", entries: [...regions, {id: "sec-permissions", label: sectionNames.permissions ?? ""}]},
		{view: "questions", label: "질의", entries: [{id: "sec-questions", label: "질의 카드"}]},
		{
			view: "impl",
			label: "구현",
			entries: [
				["sec-api", "API"],
				["sec-fields", "필드"],
				["sec-mock", "Mock"],
				["sec-errors", "오류"],
				["sec-state", "상태 키"],
				["sec-rules", "규칙"],
				["sec-reuse", "재사용"],
				["sec-tree", "파일 구조"],
			].map(([id, label]) => ({id: id ?? "", label: label ?? ""})),
		},
		{
			view: "plan",
			label: "계획",
			entries: [
				{id: "sec-scope", label: "범위와 완료 조건"},
				{id: "sec-plan", label: "구현 단계"},
				{id: "sec-followups", label: "후속 확인"},
				{id: "sec-be", label: "BE에 기대하는 것"},
			],
		},
		{view: "test", label: "검사", entries: [{id: "sec-scenarios", label: "시나리오"}]},
		{
			view: "evidence",
			label: "근거",
			entries: [
				{id: "sec-compare", label: "근거 자료 대조"},
				{id: "sec-read", label: "읽은 근거 자료"},
				{id: "sec-figma", label: "Figma 대체 그림"},
				{id: "sec-recapture", label: "그림 다시 만들기"},
			],
		},
	];
};

// ----------------------------------------------------------------------------------------
// 화면 머리
//
// 화면 이름, 화면 id, 라우트, 작성일, 수정일, 근거 자료 버전, 질의와 가정과 미정의 수를 한 곳에 둔다.
// 수는 자료에서 세고 칩을 누르면 그 항목 목록이 열린다.
// ----------------------------------------------------------------------------------------
export const countsOf = (screen: Screen): {open: number; assumed: number; unknown: number} => {
	const marks = marksOf(screen);

	return {
		open: screen.questions.filter((q) => q.state === "open").length,
		assumed: marks.filter((mark) => mark.status === "assumed").length,
		unknown: marks.filter((mark) => mark.status === "open").length,
	};
};

const markPlaces = (x: X, screen: Screen): {mark: "assumed" | "open"; where: Html; chip: Html}[] => {
	const out: {mark: "assumed" | "open"; where: Html; chip: Html}[] = [];

	for (const region of screen.regions ?? []) {
		for (const part of region.parts) {
			for (const rule of part.rules) {
				if (typeof rule === "string" || !rule.status) continue;
				out.push({
					mark: rule.status,
					where: html`${region.name} › ${part.name}. ${rule.label && `${rule.label} = `}${rule.text && inline(x, rule.text)}`,
					chip: markChip(x, rule.status, rule),
				});
			}
		}
	}
	for (const api of screen.api ?? []) {
		if (api.status) out.push({mark: api.status, where: html`${apiLabel(api)}`, chip: apiChip(x, api) || html``});
	}
	if (out.length !== marksOf(screen).length)
		throw new Error(`${screen.id}: 표시를 모은 수 ${out.length}가 자료의 표시 수와 다르다. 새 자리의 표시를 markPlaces에 더해야 한다`);

	return out;
};

const head = (x: X, screen: Screen, route: string): Html => {
	const counts = countsOf(screen);
	const places = screen.converted === false ? [] : markPlaces(x, screen);
	const openCards = screen.questions.filter((q) => q.state === "open");
	const countChip = (id: string, cls: string, word: string, n: number, rows: Html[], empty: string): Html =>
		trigger(
			x,
			id,
			() => ({
				title: `${word} ${n}`,
				body: rows.length > 0 ? html`<ul class="poplist">${rows.map((row) => html`<li>${row}</li>`)}</ul>` : html`<p>${empty}</p>`,
			}),
			`chip count ${cls}${n === 0 ? " zero" : ""}`,
			html`${word} <b>${n}</b>`,
		);
	const unconverted = screen.converted === false;

	return html`<header class="screen-head">
<p class="eyebrow">${screen.name} <span class="chip stage">${stageNames[screen.stage] ?? screen.stage}</span></p>
<h1>${screen.label}</h1>
${
	screen.summary &&
	html`<p class="lead">${inline(x, screen.summary[0] ?? "")}</p><p class="sub">${join(
		screen.summary.slice(1).map((item) => inline(x, item)),
		" ",
	)}</p>`
}
<dl class="meta"><div><dt>화면 ID</dt><dd><code>${screen.id}</code></dd></div><div><dt>라우트</dt><dd><code>${route}</code></dd></div><div><dt>작성</dt><dd>${screen.created}</dd></div><div><dt>수정</dt><dd>${screen.revised}</dd></div></dl>
<div class="counts">${countChip(
		`p-c-open-${screen.id}`,
		"c-open",
		"열린 질의",
		counts.open,
		openCards.map((q) => html`${questionChip(x, q.id)} ${q.title}`),
		"열린 질의가 없습니다.",
	)}
${
	unconverted
		? html`<span class="chip">가정, 미정 미변환</span>`
		: html`${countChip(
				`p-c-assumed-${screen.id}`,
				"c-assumed",
				"가정",
				counts.assumed,
				places.filter((p) => p.mark === "assumed").map((p) => html`${p.chip} ${p.where}`),
				"가정이 없습니다.",
			)}
${countChip(
	`p-c-unknown-${screen.id}`,
	"c-unknown",
	"미정",
	counts.unknown,
	places.filter((p) => p.mark === "open").map((p) => html`${p.chip} ${p.where}`),
	"미정이 없습니다.",
)}`
}</div>
${screen.asOf && html`<p class="versions"><span class="muted">근거 자료 판</span> ${screen.asOf.map((id) => materialChip(x, id))}</p>`}
</header>`;
};

const radio = (name: string, value: string, label: string, checked: boolean): Html =>
	html`<label class="tab"><input type="radio" name="${name}" value="${value}"${checked ? raw(" checked") : ""}><span>${label}</span></label>`;

const fullScreen = (x: X, screen: Screen, route: string): Html => {
	const toc = tocFor(screen);

	return html`<div class="scope" data-scope="${screen.id}" id="scope-${screen.id}"${hideUnlessFirst(x, screen.id)}>
${head(x, screen, route)}
<nav class="viewtabs" aria-label="읽는 사람별 보기"><div class="tabs">${[...viewNames, ["all", "전체"] as [string, string]].map(([value, label]) => radio("view", value, label, value === "screen"))}</div>
<button type="button" class="btn" data-expand="#scope-${screen.id}">모두 펼치기</button></nav>
<div class="layout" data-mode="tab">
<nav class="toc" aria-label="이 페이지"><h2>이 페이지</h2>${toc.map((group) => html`<div class="toc-group" data-view="${group.view}"><a class="toc-view" href="#v-${group.view}">${group.label}</a><ul>${group.entries.map((entry) => html`<li><a href="#${entry.id}">${entry.label}</a></li>`)}</ul></div>`)}</nav>
<div class="views">${screenPanel(x, screen)}${questionsPanel(x, screen)}${implPanel(x, screen)}${planPanel(x, screen)}${testPanel(screen)}${evidencePanel(x, screen)}</div></div></div>`;
};

const stubScreen = (
	x: X,
	screen: Screen,
	route: string,
): Html => html`<div class="scope" data-scope="${screen.id}" id="scope-${screen.id}"${hideUnlessFirst(x, screen.id)}>
${head(x, screen, route)}
<div class="layout stub"><div class="views"><section class="panel"><p class="notice">이 화면은 아직 구조화하지 않았습니다. 설계서는 Markdown 그대로이고 질의 카드만 이 시안에서 다른 화면과 함께 볼 수 있습니다.</p>
<div class="bar-row"><h3 class="sec-title">질의 카드</h3>${expandButton(`#scope-${screen.id}`)}</div>
<div class="cards">${screen.questions.map((q) => card(x, q, screen))}</div></section></div></div></div>`;

// ----------------------------------------------------------------------------------------
// 프로젝트 보기
//
// 화면과 질의 카드를 화면 자료에서 모아 만든다. 질의함의 카드는 화면의 질의 탭과 같은 자료다.
// ----------------------------------------------------------------------------------------
const projectScope = (x: X): Html => {
	const {project, screens} = x.data;
	// 열린 질의가 먼저 오고 그 안에서는 화면 순서를 지킨다.
	const all = [
		...project.questions.map((q) => ({q, owner: undefined as Screen | undefined})),
		...screens.flatMap((screen) => screen.questions.map((q) => ({q, owner: screen as Screen | undefined}))),
	].sort((left, right) => Number(left.q.state !== "open") - Number(right.q.state !== "open"));
	const count = (pick: (q: (typeof all)[number]) => boolean): number => all.filter(pick).length;

	return html`<div class="scope" data-scope="project" id="scope-project"${hideUnlessFirst(x, "project")}>
<header class="screen-head"><p class="eyebrow">프로젝트</p><h1>${project.name}</h1><p class="lead">화면 ${screens.length}개. 화면을 가로지르는 현황은 화면 자료에서 만들어 냅니다.</p></header>
<div class="layout stub"><div class="views"><section class="panel">
<section class="sec" id="sec-screens"><h3 class="sec-title">화면</h3>
<ul class="screens">${screens.map((screen) => {
		const counts = countsOf(screen);
		const converted = screen.converted !== false;

		return html`<li class="screencard"><div><h4>${screen.label} <span class="muted">${screen.name}</span></h4>
<p class="muted"><code>${screen.id}</code> 라우트 <code>${project.screens.find((item) => item.id === screen.id)?.route}</code>. 수정 ${screen.revised}</p></div>
<p><span class="chip stage">${stageNames[screen.stage] ?? screen.stage}</span> <span class="chip count c-open${counts.open === 0 ? " zero" : ""}">열린 질의 <b>${counts.open}</b></span> ${converted ? html`<span class="chip count c-assumed${counts.assumed === 0 ? " zero" : ""}">가정 <b>${counts.assumed}</b></span> <span class="chip count c-unknown${counts.unknown === 0 ? " zero" : ""}">미정 <b>${counts.unknown}</b></span>` : html`<span class="chip">미변환</span>`}</p></li>`;
	})}</ul></section>
<section class="sec" id="sec-inbox" data-spy><div class="bar-row"><h3 class="sec-title">질의함</h3>${expandButton("#sec-inbox")}</div>
<p class="hint">두 화면과 프로젝트의 카드를 모았습니다. 답하는 쪽과 상태로 거릅니다.</p>
<div class="filterbox" data-filter="inbox"><div class="filters">${filterSet("q", "to", "답하는 쪽", [["", "전체", all.length], ...askers.map((who): [string, string, number] => [who, who, count((item) => item.q.to === who)])])}${filterSet(
		"q",
		"state",
		"상태",
		[
			["", "전체", all.length],
			["open", "열림", count((item) => item.q.state === "open")],
			["resolved", "풀림", count((item) => item.q.state === "resolved")],
		],
	)}</div>
<p class="fcount" aria-live="polite"><span data-count></span>의 질의</p>
<div class="cards">${all.map((item) => card(x, item.q, item.owner, true))}</div><p class="empty" data-empty hidden>조건에 맞는 질의가 없습니다.</p></div></section>
<section class="sec" id="sec-materials" data-spy><h3 class="sec-title">근거 자료 판</h3>${table(
		["자료", "이름", "날짜", "파일"],
		project.materials.map((material) => [material.name, material.title ?? "", material.date, html`<code>${material.file}</code>`]),
	)}</section>
</section></div></div></div>`;
};

export interface Page {
	body: Html;
	popovers: Html;
}

export const renderPage = (data: Data, assets: Assets): string => {
	const x = indexData(data, assets);
	const routeOf = (id: string): string => data.project.screens.find((item) => item.id === id)?.route ?? "";
	const first = firstScopeId(x);
	const scopes = [...data.screens.map((screen) => ({id: screen.id, label: screen.label})), {id: "project", label: "프로젝트"}];
	const body = html`<header class="top"><p class="brand">설계 문서 시안 <b>${data.project.name}</b></p>
<nav class="scopes" aria-label="화면 선택"><div class="tabs">${scopes.map((scope) => radio("scope", scope.id, scope.label, scope.id === first))}</div></nav></header>
<main>${data.screens.map((screen) => (screen.converted === false ? stubScreen(x, screen, routeOf(screen.id)) : fullScreen(x, screen, routeOf(screen.id))))}${projectScope(x)}</main>`;
	const popovers = renderPopovers(x);

	return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${data.project.name} 설계 문서 시안</title>
<link rel="icon" href="data:,">
<style>${assets.css}</style>
</head>
<body>
${body.html}
${popovers.html}
<script>${assets.js}</script>
</body>
</html>
`;
};
