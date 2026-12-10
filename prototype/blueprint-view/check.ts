import type {Data, Line, Mark, Question, Screen} from "./model.js";

// ----------------------------------------------------------------------------------------
// 디스크에서 읽은 사실
//
//   figmaNodes
//      Figma 대체 그림 id별 노드 id 집합이다.
//
//   files
//      있는 파일의 `screen/이름` 또는 `materials/파일` 경로 집합이다.
// ----------------------------------------------------------------------------------------
export interface Facts {
	figmaNodes: Record<string, Set<string>>;
	files: Set<string>;
}

export const tokenPattern = /\[\[(?:([a-z]+):)?([^\]|]+)(?:\|([^\]]*))?\]\]/g;

const sections = ["permissions", "errors", "states"];
const questionId = /^[A-Z]\d+$/;
const scenarioId = /^[A-Z]+-\d+$/;

// ----------------------------------------------------------------------------------------
// 참조 검사
//
// 질의, 시나리오, 역할, 구역, 부품, 앵커(공통 명세, 용어, 제약, 노드, 권한 줄)를 모두 푼다.
// 풀리지 않는 참조는 모아서 한 번에 알리고 build를 실패시킨다. 이 검사가 이 시안의 테스트다.
// ----------------------------------------------------------------------------------------
export const checkData = (data: Data, facts: Facts): string[] => {
	const problems: string[] = [];
	const fail = (where: string, what: string): number => problems.push(`${where}: ${what}`);
	const {project} = data;

	const roleIds = new Set(project.roles.map((role) => role.id));
	const materialIds = new Set(project.materials.map((material) => material.id));
	const questions = new Map<string, {card: Question; screen: string}>();
	const scenarios = new Map<string, string>();
	const known = {
		shared: new Set(project.shared.map((item) => item.id)),
		term: new Set(project.terms.map((item) => item.id)),
		limit: new Set(project.limits.map((item) => item.id)),
		role: roleIds,
	};

	for (const screen of data.screens) {
		for (const group of screen.scenarios ?? []) {
			for (const item of group.items) {
				if (scenarios.has(item.id)) fail(`${screen.id} ${item.id}`, "시나리오 id가 둘 이상");
				scenarios.set(item.id, screen.id);
			}
		}
	}

	for (const [owner, cards] of [
		["project", project.questions] as const,
		...data.screens.map((screen) => [screen.id, screen.questions] as const),
	]) {
		for (const card of cards) {
			if (questions.has(card.id)) fail(`${owner} ${card.id}`, "질의 id가 둘 이상");
			questions.set(card.id, {card, screen: owner});
		}
	}

	const checkToken = (where: string, kind: string | undefined, id: string): void => {
		if (kind === undefined && questionId.test(id)) {
			if (!questions.has(id)) fail(where, `질의 [[${id}]]가 없다`);
			return;
		}
		if (kind === undefined && scenarioId.test(id)) {
			if (!scenarios.has(id)) fail(where, `시나리오 [[${id}]]가 없다`);
			return;
		}
		const set = known[kind as keyof typeof known];
		if (!set) fail(where, `알 수 없는 참조 [[${kind ? `${kind}:` : ""}${id}]]`);
		else if (!set.has(id)) fail(where, `${kind} 참조 [[${kind}:${id}]]가 없다`);
	};

	const walk = (value: unknown, where: string): void => {
		if (typeof value === "string") {
			for (const match of value.matchAll(tokenPattern)) checkToken(where, match[1], match[2] ?? "");
		} else if (Array.isArray(value)) {
			for (const [index, item] of value.entries()) walk(item, `${where}[${index}]`);
		} else if (value && typeof value === "object") {
			for (const [key, child] of Object.entries(value)) walk(child, `${where}.${key}`);
		}
	};

	walk(project, "project");

	for (const [index, material] of project.materials.entries()) {
		if (!facts.files.has(`materials/${material.file}`)) fail(`project.materials[${index}]`, `파일 materials/${material.file}이 없다`);
	}
	for (const limit of project.limits) {
		if (!materialIds.has(limit.from)) fail(`project.limits ${limit.id}`, `근거 자료 ${limit.from}이 없다`);
	}
	const checkScreen = (screen: Screen): void => {
		const at = (path: string): string => `${screen.id}.${path}`;
		walk(screen, screen.id);

		const regionIds = new Set((screen.regions ?? []).map((region) => region.id));
		const apiIds = new Set((screen.api ?? []).map((api) => api.id));
		const stageNumbers = new Set((screen.plan ?? []).map((stage) => stage.n));
		const deniedIds = new Set((screen.permissions?.denied ?? []).map((denied) => denied.id));
		const followupIds = new Set((screen.followups ?? []).map((followup) => followup.id));
		const partKeys = new Set((screen.regions ?? []).flatMap((region) => region.parts.map((part) => `${region.id}/${part.id}`)));
		const nodes = (frame: string): Set<string> => facts.figmaNodes[frame] ?? new Set();
		const frame = (screen.read ?? []).find((id) => id.startsWith("figma-")) ?? "";
		const need = <Id extends string | number>(set: Set<Id>, where: string, id: Id, label: string): void => {
			if (!set.has(id)) fail(where, `${label} "${id}"가 없다`);
		};
		const checks = (where: string, ids: string[] | string | undefined): void => {
			for (const id of [ids ?? []].flat()) if (!scenarios.has(id)) fail(where, `시나리오 "${id}"가 없다`);
		};
		const checkMark = (where: string, line: {status?: Mark; question?: string; waits?: string; basis?: string}): void => {
			const card = line.question ? questions.get(line.question)?.card : undefined;
			if (line.question && !card) fail(where, `질의 "${line.question}"가 없다`);
			if (line.basis && !questions.has(line.basis)) fail(where, `근거 질의 "${line.basis}"가 없다`);
			if (line.status && !line.question && !line.waits) fail(where, `${line.status} 표시에 question이나 waits가 없다`);
			if (line.status && card && card.state !== "open") fail(where, `${line.status} 표시가 풀린 질의 ${card.id}를 가리킨다`);
			if (line.status === "open" && "text" in line && line.text) fail(where, "open 표시에는 값이 없어야 한다");
		};
		const checkLines = (where: string, lines: Line[]): void => {
			for (const [index, line] of lines.entries()) if (typeof line !== "string") checkMark(`${where}[${index}]`, line);
		};

		const checkCard = (owner: Screen, card: Question, where: string): void => {
			const optionIds = new Set((card.options ?? []).map((option) => option.id));
			const place = card.where;
			if (card.state === "open") {
				if (!card.options?.length) fail(where, "열린 질의에 선택지가 없다");
				if (!card.blocks) fail(where, "열린 질의에 blocks가 없다. 빈 배열이 막지 않음이다");
				if (card.blocks?.length === 0 && !card.fallback) fail(where, "막지 않는 열린 질의에 fallback이 없다");
				if ((card.options ?? []).filter((option) => option.recommended).length !== 1) fail(where, "추천 선택지는 정확히 하나여야 한다");
			}
			if (card.state === "resolved" && (!card.how || !card.date || !card.asked || !card.answer))
				fail(where, "풀린 질의에는 how, date, asked, answer가 필요하다");
			if (card.fallback && !optionIds.has(card.fallback)) fail(where, `fallback "${card.fallback}"가 선택지에 없다`);
			for (const block of card.blocks ?? []) if (owner.converted !== false && !stageNumbers.has(block)) fail(where, `단계 ${block}가 없다`);
			if (card.image && !facts.files.has(`${owner.id}/${card.image}`)) fail(where, `그림 ${owner.id}/${card.image}.png가 없다`);
			if (place && "region" in place) {
				if (!regionIds.has(place.region)) fail(where, `구역 "${place.region}"가 없다`);
				if (!partKeys.has(`${place.region}/${place.part}`)) fail(where, `부품 "${place.region}/${place.part}"가 없다`);
			}
			for (const evidence of card.evidence ?? []) {
				if ("material" in evidence) need(materialIds, where, evidence.material, "근거 자료");
				if ("question" in evidence && !questions.has(evidence.question)) fail(where, `질의 "${evidence.question}"가 없다`);
				if ("node" in evidence && !nodes(frame).has(evidence.node)) fail(where, `Figma 노드 "${evidence.node}"가 없다`);
				if ("change" in evidence && !project.changes.some((change) => change.id === evidence.change))
					fail(where, `변경 요청서 "${evidence.change}"가 없다`);
			}
		};

		if (screen.converted === false) {
			for (const [index, card] of screen.questions.entries()) checkCard(screen, card, at(`questions[${index}]`));
			return;
		}

		const regions = screen.regions ?? [];
		regions.forEach((region, regionIndex) => {
			const where = at(`regions[${regionIndex}]`);
			if (!facts.files.has(`${screen.id}/${region.image}`)) fail(where, `그림 ${screen.id}/${region.image}.png가 없다`);
			region.parts.forEach((part, partIndex) => {
				const partWhere = `${where}.parts[${partIndex}]`;
				if (part.n !== partIndex + 1) fail(partWhere, `번호 ${part.n}가 그림 표시 순서 ${partIndex + 1}과 다르다`);
				checkLines(`${partWhere}.rules`, part.rules);
				for (const figma of part.figma) {
					const node = typeof figma === "string" ? figma : figma.node;
					if (!nodes(frame).has(node)) fail(partWhere, `Figma 노드 "${node}"가 ${frame}에 없다`);
				}
			});
			for (const edge of region.flow?.edges ?? []) {
				for (const end of [edge.from, edge.to]) if (!(end in (region.flow?.nodes ?? {}))) fail(`${where}.flow`, `노드 "${end}"가 없다`);
			}
			for (const state of Object.values(region.states ?? {})) if (!Array.isArray(state)) checks(`${where}.states`, state.check);
		});
		if (new Set(regions.map((region) => region.id)).size !== regions.length) fail(at("regions"), "구역 id가 겹친다");

		for (const [index, row] of (screen.permissions?.roles ?? []).entries()) {
			need(roleIds, at(`permissions.roles[${index}]`), row.role, "역할");
		}
		for (const [index, row] of (screen.permissions?.denied ?? []).entries()) {
			const where = at(`permissions.denied[${index}]`);
			need(regionIds, where, row.region, "구역");
			for (const who of row.who) if (who !== "none") need(roleIds, where, who, "역할");
		}
		for (const [index, api] of (screen.api ?? []).entries()) {
			need(regionIds, at(`api[${index}]`), api.region, "구역");
			checkMark(at(`api[${index}]`), api);
		}
		for (const [index, field] of (screen.fields ?? []).entries()) {
			const where = at(`fields[${index}]`);
			if (field.seen !== "pending") need(materialIds, where, field.seen, "근거 자료");
			if (field.followup) need(followupIds, where, field.followup, "후속 확인");
		}
		for (const [index, file] of (screen.mock?.files ?? []).entries()) need(apiIds, at(`mock.files[${index}]`), file.api, "API");
		for (const [index, row] of (screen.mock?.cases ?? []).entries()) {
			need(apiIds, at(`mock.cases[${index}]`), row.api, "API");
			checks(at(`mock.cases[${index}]`), row.check);
		}
		for (const [index, row] of (screen.errors?.rows ?? []).entries()) {
			const where = at(`errors.rows[${index}]`);
			need(apiIds, where, row.api, "API");
			checks(where, row.check);
			if (row.textOf) need(deniedIds, where, row.textOf, "권한 줄");
			if (!row.text && !row.textOf) fail(where, "글이 없다. text나 textOf가 필요하다");
		}
		for (const [index, row] of (screen.rules ?? []).entries()) checkLines(at(`rules[${index}].detail`), row.detail);
		for (const [index, row] of (screen.reuse ?? []).entries()) need(regionIds, at(`reuse[${index}]`), row.region, "구역");
		for (const [index, id] of (screen.asOf ?? []).entries()) need(materialIds, at(`asOf[${index}]`), id, "근거 자료");
		for (const [index, id] of (screen.read ?? []).entries()) need(materialIds, at(`read[${index}]`), id, "근거 자료");
		checkLines(at("scope.done"), screen.scope?.done ?? []);

		for (const stage of screen.plan ?? []) {
			const where = at(`plan[${stage.n}]`);
			for (const after of stage.after ?? []) need(stageNumbers, where, after, "단계");
			if (stage.status === "waiting" && !stage.on) fail(where, "waiting 단계에는 on이 필요하다");
			if (!(screen.scenarios ?? []).some((group) => group.items.some((item) => item.id.startsWith(stage.ids))))
				fail(where, `시나리오 "${stage.ids}"로 시작하는 것이 없다`);
		}
		for (const group of screen.scenarios ?? []) {
			for (const item of group.items) {
				const where = at(`scenarios ${item.id}`);
				if (!regionIds.has(item.at) && !sections.includes(item.at)) fail(where, `구역이나 절 "${item.at}"가 없다`);
				const owners = (screen.plan ?? []).filter((stage) => item.id.startsWith(stage.ids));
				if (owners.length !== 1) fail(where, `이 시나리오를 맡은 계획 단계가 ${owners.length}개다`);
			}
		}

		for (const [index, card] of screen.questions.entries()) checkCard(screen, card, at(`questions[${index}]`));
	};

	for (const screen of data.screens) checkScreen(screen);

	return problems;
};
