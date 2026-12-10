import {tokenPattern} from "./check.js";
import {type Html, type Hole, esc, html, join, raw} from "./html.js";
import type {Api, Data, Evidence, Line, LineObject, Mark, PlanStage, Question, Screen} from "./model.js";

// ----------------------------------------------------------------------------------------
// 화면 만들 때 쓰는 색인
//
//   pops
//      팝오버 id별 제목과 본문을 만드는 함수다. 본문을 만들다 다른 팝오버를 부르면 pops가 늘고
//      renderPopovers가 더 늘지 않을 때까지 되풀이한다.
//
//   frames
//      Figma 대체 그림 id별 SVG 원문이다.
//
//   images
//      `화면 id/그림 이름` 별 PNG data URI다.
// ----------------------------------------------------------------------------------------
export interface Assets {
	css: string;
	js: string;
	images: Record<string, string>;
	frames: Record<string, string>;
}

export interface PopContent {
	title: Hole;
	body: Hole;
}

export interface X {
	data: Data;
	assets: Assets;
	cards: Map<string, {q: Question; owner?: Screen}>;
	tests: Map<
		string,
		{id: string; at: string; text: string; tags: string[]; layer: string; file: string; screen: Screen; stage?: PlanStage}
	>;
	pops: Map<string, () => PopContent>;
}

export const sectionNames: Record<string, string> = {permissions: "권한", errors: "오류", states: "대기, 빈 값, 실패"};
export const stageNames: Record<string, string> = {design: "설계 중"};

export const indexData = (data: Data, assets: Assets): X => {
	const cards = new Map<string, {q: Question; owner?: Screen}>();
	const tests: X["tests"] = new Map();

	for (const q of data.project.questions) cards.set(q.id, {q});
	for (const screen of data.screens) {
		for (const q of screen.questions) cards.set(q.id, {q, owner: screen});
		for (const group of screen.scenarios ?? []) {
			for (const item of group.items) {
				const stage = (screen.plan ?? []).find((candidate) => item.id.startsWith(candidate.ids));
				tests.set(item.id, {...item, layer: group.layer, file: group.file, screen, stage});
			}
		}
	}

	return {data, assets, cards, tests, pops: new Map()};
};

export const shortDate = (date: string): string => date.slice("2026-".length);
export const ownerName = (owner?: Screen): string => owner?.label ?? "프로젝트";

export const materialOf = (x: X, id: string) => {
	const found = x.data.project.materials.find((material) => material.id === id);
	if (!found) throw new Error(`근거 자료 ${id}가 없다`);

	return found;
};

export const areaName = (screen: Screen, at: string): string =>
	screen.regions?.find((region) => region.id === at)?.name ?? sectionNames[at] ?? at;

// ----------------------------------------------------------------------------------------
// 팝오버 연결
//
// 같은 id를 여러 번 불러도 팝오버는 하나만 만든다. 눌러서 같은 자리에서 열린다.
// ----------------------------------------------------------------------------------------
export const trigger = (x: X, id: string, make: () => PopContent, cls: string, label: Hole): Html => {
	if (!x.pops.has(id)) x.pops.set(id, make);

	return html`<button type="button" class="${cls}" popovertarget="${id}">${label}</button>`;
};

export const renderPopovers = (x: X): Html => {
	const out: Html[] = [];
	const emitted = new Set<string>();

	while (emitted.size < x.pops.size) {
		for (const [id, make] of [...x.pops]) {
			if (emitted.has(id)) continue;
			emitted.add(id);
			const {title, body} = make();
			out.push(html`<div popover id="${id}" class="pop" aria-label="${typeof title === "string" ? title : ""}">
	<div class="pop-head"><h2>${title}</h2><button type="button" class="pop-x" popovertarget="${id}" popovertargetaction="hide" autofocus>닫기</button></div>
	<div class="pop-body">${body}</div>
</div>`);
		}
	}

	return join(out, "\n");
};

// ----------------------------------------------------------------------------------------
// 인라인 글
//
// 백틱은 code, 별표 둘은 굵게로 바꾸고 `[[...]]`는 눌러서 여는 칩으로 바꾼다.
// ----------------------------------------------------------------------------------------
export const rich = (text: string): Html =>
	raw(
		esc(text)
			.replace(/`([^`]+)`/g, "<code>$1</code>")
			.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>"),
	);

export const inline = (x: X, text: string): Html => {
	const out: Hole[] = [];
	let last = 0;

	for (const match of text.matchAll(tokenPattern)) {
		const [whole, kind, id, label] = match;
		out.push(rich(text.slice(last, match.index)), token(x, kind, id ?? "", label));
		last = (match.index ?? 0) + (whole?.length ?? 0);
	}
	out.push(rich(text.slice(last)));

	return html`${out}`;
};

const token = (x: X, kind: string | undefined, id: string, label: string | undefined): Html => {
	if (!kind) return x.cards.has(id) ? questionChip(x, id, label) : scenarioChip(x, id, label);
	if (kind === "role") return roleChip(x, id, label);

	return softRef(x, kind, id, label);
};

export const questionChip = (x: X, id: string, label?: string): Html => {
	const found = x.cards.get(id);
	if (!found) throw new Error(`질의 ${id}가 없다`);

	return trigger(
		x,
		`p-q-${id}`,
		() => ({title: html`${id} ${found.q.title}`, body: cardBody(x, found.q, found.owner)}),
		"chip q",
		label ? rich(label) : id,
	);
};

export const scenarioChip = (x: X, id: string, label?: string): Html =>
	trigger(
		x,
		`p-t-${id}`,
		() => {
			const test = x.tests.get(id);
			if (!test) throw new Error(`시나리오 ${id}가 없다`);

			return {
				title: html`${id} 시나리오`,
				body: html`<p class="pop-quote">${test.text}</p>
<dl class="kv-list">
<dt>구역</dt><dd>${areaName(test.screen, test.at)}</dd>
<dt>태그</dt><dd>${join(
					test.tags.map((tag) => html`<span class="chip tag-${tag}">${tag}</span>`),
					" ",
				)}</dd>
<dt>계층</dt><dd>${test.layer}</dd>
${test.stage && html`<dt>계획</dt><dd>${test.stage.n}단계. ${rich(test.stage.work)}</dd>`}
<dt>파일</dt><dd><code>${test.file}</code></dd>
</dl>
<p class="muted">테스트 제목은 <code>[${id}] 문장</code> 그대로 씁니다.</p>`,
			};
		},
		"chip t",
		label ? rich(label) : id,
	);

export const roleChip = (x: X, id: string, label?: string): Html =>
	trigger(
		x,
		`p-r-${id}`,
		() => {
			const role = x.data.project.roles.find((candidate) => candidate.id === id);

			return {
				title: html`${role?.name} <code>${id}</code>`,
				body: html`<p>${role?.does}</p><p class="muted">역할의 이름과 코드는 프로젝트에서 한 번만 정합니다.</p>`,
			};
		},
		"chip role",
		label ? rich(label) : html`<code>${id}</code>`,
	);

const softRef = (x: X, kind: string, id: string, label: string | undefined): Html => {
	const {project} = x.data;
	const make = (): PopContent => {
		if (kind === "shared") {
			const item = project.shared.find((candidate) => candidate.id === id);

			return {
				title: html`${item?.name} <span class="chip">공통 ${item?.group}</span>`,
				body: html`<p>${rich(item?.rule ?? "")}</p><p class="muted">코드 <code>${item?.code}</code>. 여러 화면이 같이 쓰므로 정의는 한 곳에 있습니다.</p>`,
			};
		}
		if (kind === "term") {
			const item = project.terms.find((candidate) => candidate.id === id);

			return {
				title: html`${item?.name} <span class="chip">용어</span>`,
				body: html`<p>${item?.means}</p><p class="muted">코드 <code>${item?.code}</code></p>
${item?.flow && html`<ul class="plain">${item.flow.map((step) => html`<li><code>${step.from}</code> → <code>${step.to}</code> ${step.on}. ${rich(step.who)}</li>`)}</ul>`}`,
			};
		}
		const item = project.limits.find((candidate) => candidate.id === id);
		const from = item ? materialOf(x, item.from) : undefined;

		return {
			title: html`${item?.name} <span class="chip">제약</span>`,
			body: html`<p>${item?.rule}</p><p class="muted">적용 ${item?.scope}. 출처 ${from?.name} ${from && shortDate(from.date)} ${item?.at}</p>`,
		};
	};
	const fallbackLabel =
		kind === "shared"
			? project.shared.find((item) => item.id === id)?.name
			: (project[kind === "term" ? "terms" : "limits"].find((item) => item.id === id)?.name ?? id);

	return trigger(x, `p-${kind}-${id}`, make, "soft", label ? rich(label) : fallbackLabel);
};

// ----------------------------------------------------------------------------------------
// 임시 값과 미정 표시
//
// 눌러야 보이는 표시가 아니다. 칩이 늘 줄 안에 있고 누르면 질의 카드나 기다리는 것이 열린다.
// ----------------------------------------------------------------------------------------
export const waitsNames: Record<string, string> = {spec: "spec 대기"};

export const markChip = (x: X, mark: Mark, detail: {question?: string; waits?: string; id?: string; make?: () => PopContent}): Html => {
	const word = mark === "assumed" ? "가정" : "미정";
	const cls = mark === "assumed" ? "chip assumed" : "chip unknown";

	if (detail.question) {
		const found = x.cards.get(detail.question);
		if (!found) throw new Error(`질의 ${detail.question}가 없다`);
		const id = detail.question;

		return trigger(
			x,
			`p-q-${id}`,
			() => ({title: html`${id} ${found.q.title}`, body: cardBody(x, found.q, found.owner)}),
			cls,
			html`<b>${word}</b> ${id}`,
		);
	}
	const label = waitsNames[detail.waits ?? ""] ?? detail.waits;

	return trigger(
		x,
		`p-w-${detail.id ?? detail.waits}`,
		detail.make ?? (() => ({title: `${word} ${label}`, body: html`<p>${label}</p>`})),
		cls,
		html`<b>${word}</b> ${label}`,
	);
};

export const line = (x: X, item: Line): Html => {
	if (typeof item === "string") return html`<span class="val">${inline(x, item)}</span>`;
	const {label, text, status, question, waits, basis} = item;

	return html`${label && html`<b class="lab">${label}</b>`}<span class="val">${text && inline(x, text)}${status && html` ${markChip(x, status, {question, waits})}`}${!status && question && html` ${questionChip(x, question)}`}${basis && html` <span class="basis">근거 ${questionChip(x, basis)}</span>`}</span>`;
};

export const lineList = (x: X, items: Line[], cls = "rules"): Html =>
	html`<ul class="${cls}">${items.map((item) => {
		const labeled = typeof item !== "string" && item.label;

		return html`<li class="${labeled ? "kv" : "wide"}">${line(x, item)}</li>`;
	})}</ul>`;

export const plainList = (x: X, items: string[], cls = "plain"): Html =>
	html`<ul class="${cls}">${items.map((item) => html`<li>${inline(x, item)}</li>`)}</ul>`;

// ----------------------------------------------------------------------------------------
// 질의 카드
//
// 열린 카드는 접지 않고 풀린 카드만 접는다. 같은 본문을 화면의 질의 탭, 질의함, 팝오버가 쓴다.
// ----------------------------------------------------------------------------------------
export const stateLabel = (q: Question): string => {
	if (q.state === "open") return `${q.to} 답 대기`;

	return `${q.how === "dev" ? "개발 결정" : "추천대로 확정"} ${shortDate(q.date ?? "")}`;
};

const whereText = (owner: Screen | undefined, where: Question["where"]): Html | undefined => {
	if (!where) return undefined;
	if ("text" in where) return html`${where.text}`;
	const region = owner?.regions?.find((candidate) => candidate.id === where.region);
	const part = region?.parts.find((candidate) => candidate.id === where.part);

	return html`${region?.name} › ${part?.name}`;
};

const evidenceItem = (x: X, evidence: Evidence): Html => {
	if ("question" in evidence) return html`<li>${questionChip(x, evidence.question)}</li>`;
	if ("change" in evidence) {
		const change = x.data.project.changes.find((candidate) => candidate.id === evidence.change);

		return html`<li>변경 요청서 <code>${change?.name}</code></li>`;
	}
	if ("node" in evidence) return html`<li>${evidence.text} ${figmaChip(x, evidence.node, "figma-list")}</li>`;
	const material = materialOf(x, evidence.material);

	return html`<li>${materialChip(x, evidence.material)} <code>${material.file}</code>${evidence.at && html` ${rich(evidence.at)}`}</li>`;
};

export const cardBody = (x: X, q: Question, owner?: Screen, withState = true): Html => {
	if (q.state === "resolved") {
		return html`<dl class="kv-list"><dt>질문</dt><dd>${rich(q.asked ?? "")}</dd><dt>답</dt><dd>${rich(q.answer ?? "")}</dd>
<dt>답한 쪽</dt><dd>${q.to}</dd><dt>상태</dt><dd>${stateLabel(q)}</dd></dl>`;
	}
	const place = whereText(owner, q.where);
	const image = q.image && owner ? x.assets.images[`${owner.id}/${q.image}`] : undefined;
	const blocks = q.blocks?.length ? `${q.blocks.join(", ")}단계` : "없음";

	return html`<dl class="kv-list">
<dt>답할 쪽</dt><dd><b>${q.to}</b></dd>
${withState && html`<dt>상태</dt><dd><span class="chip wait">${stateLabel(q)}</span></dd>`}
<dt>막는 단계</dt><dd>${blocks}</dd>
${place && html`<dt>걸린 곳</dt><dd>${place}</dd>`}
${q.now && html`<dt>지금</dt><dd>${rich(q.now)}</dd>`}
${q.why && html`<dt>이유</dt><dd>${rich(q.why)}</dd>`}
${q.evidence && html`<dt>근거</dt><dd><ul class="plain">${q.evidence.map((item) => evidenceItem(x, item))}</ul></dd>`}
</dl>
${image && html`<img class="card-img" src="${image}" alt="${q.id} 자리. 표에서 이 질의가 걸린 칸을 빨간 상자로 표시">`}
<h4>선택지</h4>
<ol class="opts">${(q.options ?? []).map(
		(option) => html`<li class="${option.recommended ? "rec" : ""}">
<span class="opt-id">${option.id}</span>
<div><p class="opt-answer">${rich(option.answer)} ${option.recommended && html`<span class="chip rec">★ FE 추천</span>`} ${q.fallback === option.id && html`<span class="chip fb">답이 오기 전까지 사용</span>`}</p>
<p class="opt-change">화면에서 달라지는 것: ${rich(option.change)}</p></div></li>`,
	)}</ol>`;
};

export const card = (x: X, q: Question, owner?: Screen, showOwner = false): Html => {
	const attrs = `id="q-${q.id}" data-item data-to="${esc(q.to)}" data-state="${q.state}"`;
	const ownerChip = showOwner && html`<span class="chip owner">${ownerName(owner)}</span>`;
	const head = html`<span class="qid">${q.id}</span><span class="qtitle">${rich(q.title)}</span>${ownerChip}<span class="chip ${q.state === "open" ? "wait" : "done"}">${stateLabel(q)}</span>`;

	if (q.state === "open") {
		return html`<article class="card open" ${raw(attrs)}><header class="card-head">${head}</header><div class="card-body">${cardBody(x, q, owner, false)}</div></article>`;
	}

	return html`<details class="card done" ${raw(attrs)}><summary class="card-head">${head}</summary><div class="card-body">${cardBody(x, q, owner)}</div></details>`;
};

// ----------------------------------------------------------------------------------------
// 근거 자료와 Figma 칩
//
// Figma 칩은 대체 그림 전체에서 그 노드에 빨간 테두리를 그린 그림을 같은 자리에서 연다.
// ----------------------------------------------------------------------------------------
export const materialChip = (x: X, id: string): Html => {
	const material = materialOf(x, id);

	return trigger(
		x,
		`p-m-${id}`,
		() => ({
			title: html`${material.name} ${material.title && html`<span class="muted">${material.title}</span>`}`,
			body: html`<dl class="kv-list"><dt>날짜</dt><dd>${material.date}</dd><dt>파일</dt><dd><code>materials/${material.file}</code></dd>
${material.commit && html`<dt>커밋</dt><dd><code>${material.commit}</code></dd>`}${material.note && html`<dt>비고</dt><dd>${material.note}</dd>`}</dl>`,
		}),
		"chip m",
		`${material.name} ${shortDate(material.date)}`,
	);
};

export const nodeUri = (x: X, frame: string, node: string): string => {
	const dashed = node.replace(":", "-");
	const svg = (x.assets.frames[frame] ?? "").replace("</style>", `#node-${dashed}>.target{display:inline}</style>`);

	return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
};

export const figmaChip = (x: X, node: string, frame: string, note?: string): Html => {
	const material = materialOf(x, frame);

	return html`${trigger(
		x,
		`p-n-${frame}-${node.replace(":", "-")}`,
		() => {
			const name = new RegExp(`data-figma-node="${node}" data-name="([^"]*)"`).exec(x.assets.frames[frame] ?? "")?.[1] ?? "";

			return {
				title: html`Figma ${node} ${name}`,
				body: html`<img class="node-img" src="${nodeUri(x, frame, node)}" alt="${material.title} 프레임에서 ${name} 노드를 빨간 테두리로 표시"><p class="muted">${material.name} ${material.title}, ${shortDate(material.date)} 판. 대체 그림이라 실제 시각 디자인과 다릅니다.</p>`,
			};
		},
		"chip fig",
		html`<span aria-hidden="true">◇</span> ${node}`,
	)}${note && html` <span class="muted">${note}</span>`}`;
};

export const apiLabel = (api: Pick<Api, "method" | "path">): Html =>
	html`<code class="method">${api.method}</code> <code class="path">${api.path}</code>`;

export const apiMark = (x: X, api: Api, make: () => PopContent): Html | false =>
	api.status ? markChip(x, api.status, {waits: api.waits, id: api.id, make}) : false;

export const table = (
	headers: string[],
	rows: Hole[][],
	cls = "",
): Html => html`<div class="tablewrap"><table class="grid ${cls}"><thead><tr>${headers.map((header) => html`<th scope="col">${header}</th>`)}</tr></thead>
<tbody>${rows.map((row) => html`<tr>${row.map((cell, index) => html`<td data-label="${headers[index]}">${cell}</td>`)}</tr>`)}</tbody></table></div>`;

export const marksOf = (value: unknown): LineObject[] => {
	if (Array.isArray(value)) return value.flatMap(marksOf);
	if (!value || typeof value !== "object") return [];
	const found = Object.values(value).flatMap(marksOf);

	return "status" in value && (value.status === "assumed" || value.status === "open") ? [value as LineObject, ...found] : found;
};
