import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {access, mkdtemp, mkdir, readFile, readdir, rename, rm, symlink, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import test from "node:test";
import {fileURLToPath} from "node:url";

import {assertMentions} from "./helpers/router-contract.js";

import {buildSkill} from "../src/build.js";
import {checkGeneratedSkill} from "../src/check-generated.js";
import {buildSkillPaths, isBuildableSkill, listSkillNames} from "../src/config.js";
import {parseFrontmatter, parseSections, readResolvedSkillDocuments, readSkillRules} from "../src/parser.js";
import {generateRuleContractMarkdown, generateRulesIndexMarkdown} from "../src/routing.js";
import type {LoadedSkillDocument, SkillCompanion} from "../src/types.js";
import {assertRuleDiscipline} from "../src/rule-discipline.js";
import {validateSkill} from "../src/validate.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 단계별 로딩 테스트의 데이터
//
// EmptyExampleBody  예시가 비어 있어 contract를 만들 수 없는 규칙입니다. 빌드에 실패한 경우, 이미 있는 파일이 유지되는지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const packageDir = path.resolve(currentDir, "..");
const tsxCliPath = path.join(packageDir, "node_modules", "tsx", "dist", "cli.mjs");
const validateModulePath = path.join(packageDir, "script", "validate.ts");
const EmptyExampleBody = [
	"---",
	"title: Fixture Rule",
	"titleKo: 픽스처 규칙",
	"impact: HIGH",
	"impactDescription: Fixture impact description.",
	"appliesWhen: Editing owner code.",
	"tags: fixture",
	"---",
	"",
	"## Fixture Rule",
	"",
	"**Impact: HIGH (Fixture impact description.)**",
	"",
	"Fixture normative guidance.",
	"",
	"**Incorrect 1**",
	"",
	"```ts",
	"```",
	"",
	"**Correct 1**",
	"",
	"```ts",
	"```",
	"",
].join("\n");
const defaultMetadata = {
	title: "Fixture Convention",
	version: "1.0.0",
	organization: "Fixture Team",
	abstract: "Fixture skill used by package integration tests.",
} as const;
const directCompanions: SkillCompanion[] = [
	{skill: "typescript", mode: "required"},
	{skill: "css", mode: "conditional", appliesWhen: "Changing a class contract."},
];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트용 규칙의 값
//
// body         규칙 파일의 전체 내용입니다. 있는 경우, 나머지 값은 파일명만 사용합니다.
// bodyMarker   생성물에 본문이 포함되는지 확인할 수 있도록 산문에 넣는 글입니다.
// frontmatter  frontmatter의 전체 내용입니다. 있는 경우, 키별 값은 본문의 제목과 Impact 줄에만 사용합니다.
// appliesWhen  null인 경우, 키를 적지 않습니다. 없는 경우, 기본 조건을 적습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface RuleFixture {
	body?: string;
	bodyMarker?: string;
	fileName?: string;
	frontmatter?: string;
	title?: string;
	titleKo?: string;
	impact?: string;
	impactDescription?: string;
	appliesWhen?: string | null;
	requiredOnCompletion?: boolean;
	requiresSelected?: string[];
	reviewWith?: string[];
	tags?: string[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트용 스킬의 값
//
// withEntrypoint  거짓인 경우, `SKILL.md`를 만들지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface SkillFixture {
	metadata?: Record<string, unknown>;
	rules?: RuleFixture[];
	sections?: SectionFixture[];
	withEntrypoint?: boolean;
}

interface SectionFixture {
	impact?: string;
	order: number;
	prefix: string;
	title: string;
	titleKo?: string;
}

const createFixtureRoot = async (): Promise<string> => await mkdtemp(path.join(tmpdir(), "agent-conventions-progressive-"));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙의 frontmatter 생성
//
// @desc  전달된 값과 기본값으로 frontmatter를 반환하며, 기본값이 없는 라우팅 키는 전달된 경우에만 적습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const buildFrontmatter = (rule: RuleFixture): string => {
	if (rule.frontmatter !== undefined) return rule.frontmatter;

	return [
		`title: ${rule.title ?? "Fixture Rule"}`,
		`titleKo: ${rule.titleKo ?? "픽스처 규칙"}`,
		`impact: ${rule.impact ?? "HIGH"}`,
		`impactDescription: ${rule.impactDescription ?? "Fixture impact description."}`,

		rule.appliesWhen === null ? undefined : `appliesWhen: ${rule.appliesWhen ?? "Editing fixture code."}`,
		rule.requiresSelected === undefined ? undefined : `requiresSelected: ${rule.requiresSelected.join(", ")}`,
		rule.requiredOnCompletion === undefined ? undefined : `requiredOnCompletion: ${String(rule.requiredOnCompletion)}`,
		rule.reviewWith === undefined ? undefined : `reviewWith: ${rule.reviewWith.join(", ")}`,
		`tags: ${(rule.tags ?? ["fixture"]).join(", ")}`,
	]
		.filter((line): line is string => line !== undefined)
		.join("\n");
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트용 스킬의 생성
//
// @desc  전달된 값과 기본값으로 메타데이터, 진입점, 섹션, 규칙의 파일을 스킬 루트에 저장합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const writeSkillFixture = async (skillRootDir: string, skillName: string, fixture: SkillFixture = {}): Promise<void> => {
	const skillDir = path.join(skillRootDir, skillName);
	const rulesDir = path.join(skillDir, "rules");
	const sections = fixture.sections ?? [{order: 1, title: "Fixture Rules", prefix: "fixture", impact: "HIGH"}];
	await mkdir(rulesDir, {recursive: true});
	await writeFile(path.join(skillDir, "metadata.json"), `${JSON.stringify({...defaultMetadata, ...fixture.metadata}, null, 2)}\n`, "utf8");

	if (fixture.withEntrypoint !== false) {
		await writeFile(path.join(skillDir, "SKILL.md"), `---\nname: ${skillName}\ndescription: Fixture skill.\n---\n`, "utf8");
	}
	await writeFile(
		path.join(rulesDir, "_sections.md"),
		sections
			.map(
				(section) =>
					`## ${section.order}. ${section.title} (${section.prefix})\n\n**TitleKo:** ${section.titleKo ?? "픽스처 섹션"}\n\n**Impact:** ${section.impact ?? "HIGH"}\n\n**Description:** ${section.title} rules.`,
			)
			.join("\n\n"),
		"utf8",
	);

	for (const [index, rule] of (fixture.rules ?? [{}]).entries()) {
		const fileName = rule.fileName ?? `fixture-rule-${index + 1}.md`;
		const impact = rule.impact ?? "HIGH";
		const impactDescription = rule.impactDescription ?? "Fixture impact description.";
		await writeFile(
			path.join(rulesDir, fileName),
			rule.body ??
				`---\n${buildFrontmatter(rule)}\n---\n## ${rule.title ?? "Fixture Rule"}\n\n**Impact: ${impact} (${impactDescription})**\n\n${rule.bodyMarker ?? "Fixture normative guidance."}\n\n**Incorrect 1**\n\n\`\`\`ts\nconst bad = true;\n\`\`\`\n\n**Correct 1**\n\n\`\`\`ts\nconst good = true;\n\`\`\`\n`,
			"utf8",
		);
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬 루트의 준비
//
// @desc  임시 스킬 루트를 만들어 run에 전달하며, 실행이 끝난 후 폴더를 삭제합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const withFixtureRoot = async (run: (skillRootDir: string) => Promise<void>): Promise<void> => {
	const skillRootDir = await createFixtureRoot();

	try {
		await run(skillRootDir);
	} finally {
		await rm(skillRootDir, {recursive: true, force: true});
	}
};

interface CreateSymlinkOrSkipArgs {
	context: {skip: (message?: string) => void};
	targetPath: string;
	linkPath: string;
	type: "file" | "dir";
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 심볼릭 링크의 생성
//
// @desc  심볼릭 링크를 만들며, 운영 체제에서 허용하지 않는 경우 테스트를 건너뛰고 거짓을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const createSymlinkOrSkip = async (args: CreateSymlinkOrSkipArgs): Promise<boolean> => {
	try {
		await symlink(args.targetPath, args.linkPath, args.type);
		return true;
	} catch (error) {
		const errorCode = (error as NodeJS.ErrnoException).code;
		if (errorCode === "EPERM" || errorCode === "EACCES" || errorCode === "ENOTSUP" || errorCode === "ENOSYS") {
			args.context.skip(`Symlink creation is unavailable: ${errorCode}`);
			return false;
		}

		throw error;
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 콘솔 출력의 수집
//
// @desc  run을 실행하는 동안 `console.log`로 출력된 글을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const captureConsoleLogs = async (run: () => Promise<void>): Promise<string[]> => {
	const logs: string[] = [];
	const originalConsoleLog = console.log;
	console.log = (message?: unknown) => logs.push(String(message));

	try {
		await run();
	} finally {
		console.log = originalConsoleLog;
	}

	return logs;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 폴더 내용의 스냅샷 조회
//
// @desc  폴더에 있는 모든 파일의 상대 경로와 base64로 변환한 내용을 경로의 순서로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readFileTreeSnapshot = async (rootDir: string, currentDir: string = rootDir): Promise<[string, string][]> => {
	const entries = await readdir(currentDir, {withFileTypes: true});
	const snapshot: [string, string][] = [];

	for (const entry of entries) {
		const entryPath = path.join(currentDir, entry.name);

		if (entry.isDirectory()) {
			snapshot.push(...(await readFileTreeSnapshot(rootDir, entryPath)));
			continue;
		}

		if (entry.isFile()) snapshot.push([path.relative(rootDir, entryPath), (await readFile(entryPath)).toString("base64")]);
	}

	return snapshot.sort(([leftPath], [rightPath]) => leftPath.localeCompare(rightPath, "en-US"));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 라우팅 테스트용 문서의 생성
//
// @desc  정렬 결과를 확인할 수 있도록, 섹션과 규칙을 정렬하지 않은 스킬 문서를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const createRoutingDocument = (): LoadedSkillDocument => ({
	skillName: "react",
	metadata: {title: "React Convention", version: "2.0.0", organization: "Fixture Team", abstract: "Routing fixture."},
	sections: [
		{order: 2, title: "State", titleKo: "상태", lead: "", prefix: "state", impact: "HIGH", description: "State rules."},
		{
			order: 1,
			title: "Composition",
			titleKo: "조립",
			lead: "",
			prefix: "composition",
			impact: "CRITICAL",
			description: "Composition rules.",
		},
	],
	rules: [
		{
			fileName: "state-observe.md",
			prefix: "state",
			title: "Observe State",
			titleKo: "상태 관찰",
			impact: "HIGH",
			impactDescription: "State impact.",
			tags: ["state", "watch"],
			appliesWhen: "Reading state from an external owner.",
			requiredOnCompletion: true,
			requiresSelected: [],
			reviewWith: [],
			body: "## Observe State\n\n**Incorrect 1** hidden body\n\n**Correct 1** hidden body",
			source: "## Observe State\n\n**Incorrect 1** hidden body\n\n**Correct 1** hidden body",
		},
		{
			fileName: "composition-second.md",
			prefix: "composition",
			title: "Second Composition",
			titleKo: "두 번째 조립",
			impact: "HIGH",
			impactDescription: "Second impact.",
			tags: ["composition", "owner"],
			appliesWhen: "Adding the second composition boundary.",
			requiredOnCompletion: false,
			requiresSelected: [],
			reviewWith: [],
			body: "## Second Composition\n\n**Incorrect 1** hidden body\n\n**Correct 1** hidden body",
			source: "## Second Composition\n\n**Incorrect 1** hidden body\n\n**Correct 1** hidden body",
		},
		{
			fileName: "composition-first.md",
			prefix: "composition",
			title: "First Composition",
			titleKo: "첫 번째 조립",
			impact: "CRITICAL",
			impactDescription: "First impact.",
			tags: ["owner", "composition"],
			appliesWhen: "Adding the first composition boundary.",
			requiredOnCompletion: false,
			requiresSelected: ["state-observe", "typescript/types-reuse-contracts"],
			reviewWith: ["state-observe", "typescript/types-reuse-contracts"],
			body: "## First Composition\n\n**Incorrect 1** hidden body\n\n**Correct 1** hidden body",
			source: "## First Composition\n\n**Incorrect 1** hidden body\n\n**Correct 1** hidden body",
		},
	],
});

// -----------------------------------------------------------------------------------------------------------------------------------------
// Routing digest의 조회
//
// @desc  `RULES_INDEX.md`의 본문에서 digest를 읽어 반환하며, digest가 없는 경우 테스트에 실패합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readRoutingDigest = (source: string): string => {
	const digest = source.match(/Routing digest: `(sha256:[a-f0-9]{64})`/)?.[1];

	assert.ok(digest, "routing digest should be rendered");
	return digest;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 저장소에 있는 스킬의 변경 조회
//
// @desc  테스트 전후를 비교할 수 있도록, `skill` 폴더의 git 상태를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readRealSkillGitStatus = (): string => {
	const result = spawnSync("git", ["status", "--short", "--untracked-files=all", "--", "skill"], {cwd: packageDir, encoding: "utf8"});

	assert.equal(result.status, 0, result.stderr);
	return result.stdout;
};

test("compact rule index is deterministic, complete, routing-only, and body-free", () => {
	const document = createRoutingDocument();
	const first = generateRulesIndexMarkdown(document, directCompanions);
	const second = generateRulesIndexMarkdown(document, directCompanions);

	assert.equal(first, second);
	assert.match(first, /Routing digest: `sha256:[a-f0-9]{64}`/);
	assert.match(first, /Skill: `react`/);
	assert.doesNotMatch(first, /Version:|Local rules:/);
	assert.doesNotMatch(first, /^### /m);
	assert.match(first, /^## Local Rules$/m);
	assert.match(first, /Adding the first composition boundary\./);
	assert.match(first, /reviewWith:/);
	assert.match(first, /completionGate/);
	assert.doesNotMatch(first, /requiresSelected/);
	assert.doesNotMatch(first, /Impact:|Tags:|First Composition/);
	assert.match(first, /`typescript` \(`required`\).*\.\.\/typescript\/SKILL\.md.*\.\.\/typescript\/RULES_INDEX\.md/);
	assert.match(first, /`css` \(`conditional`\).*Changing a class contract\./);
	assert.doesNotMatch(first, /Incorrect|Correct|hidden body/);
	assert.doesNotMatch(first, /typescript\/rules\//);

	const entries = Array.from(first.matchAll(/^- ([A-Z0-9]\d+) \| ([^ |]+) \|/gm), (match) => ({
		ordinal: match[1],
		id: match[2],
		fileName: `${match[2]}.md`,
	}));

	assert.deepEqual(entries, [
		{ordinal: "R01", id: "composition-first", fileName: "composition-first.md"},
		{ordinal: "R02", id: "composition-second", fileName: "composition-second.md"},
		{ordinal: "R03", id: "state-observe", fileName: "state-observe.md"},
	]);
});

test("generated MEDIUM contract preserves the normative prefix and carries only the first example pair", () => {
	const rule = createRoutingDocument().rules[0];
	rule.impact = "MEDIUM";
	rule.body = [
		"## Observe State",
		"",
		"**Impact: MEDIUM (State impact.)**",
		"",
		"Keep the observable owner contract.  ",
		"Continue on the next rendered line.",
		"",
		"- Preserve the source of truth.",
		"",
		"**Incorrect (hidden example):**",
		"",
		"```ts",
		"const hiddenBad = true;",
		"```",
		"",
		"**Correct (hidden example):**",
		"",
		"```ts",
		"const hiddenGood = true;",
		"```",
		"",
		"**Correct (second example):**",
		"",
		"```ts",
		"const secondGood = true;",
		"```",
	].join("\n");

	const contract = generateRuleContractMarkdown(rule);

	assert.match(contract, /^# Observe State$/m);
	assert.match(contract, /Keep the observable owner contract\./);
	assert.match(contract, /Keep the observable owner contract\.\\\nContinue on the next rendered line\./);
	assert.match(contract, /Preserve the source of truth\./);
	assertMentions(contract, ["Required on completion:", "마무리 시 항상 적용"], "contract");
	assert.match(contract, /\[full rule\]\(\.\.\/rules\/state-observe\.md\)/);
	assert.match(
		contract,
		/\*\*Incorrect \(hidden example\):\*\*[\s\S]*hiddenBad[\s\S]*\*\*Correct \(hidden example\):\*\*[\s\S]*hiddenGood/,
	);
	assert.doesNotMatch(contract, /secondGood/);
	assert.doesNotMatch(contract, /[ \t]+$/m);
});

test("long Impact and Description declarations may fold across source lines", () => {
	const foldedRule = createRoutingDocument().rules[0];
	foldedRule.impact = "MEDIUM";
	foldedRule.body = [
		"## Observe State",
		"",
		"**Impact: MEDIUM (State",
		"impact.)**",
		"",
		"Keep the observable owner contract.",
		"",
		"**Incorrect (hidden example):**",
		"",
		"```ts",
		"const hiddenBad = true;",
		"```",
		"",
		"**Correct (hidden example):**",
		"",
		"```ts",
		"const hiddenGood = true;",
		"```",
	].join("\n");

	assert.match(generateRuleContractMarkdown(foldedRule), /^\*\*Impact: MEDIUM \(State impact\.\)\*\*$/m);

	const driftedRule = createRoutingDocument().rules[0];
	driftedRule.impact = "MEDIUM";
	driftedRule.body = foldedRule.body.replace("impact.)**", "impact drift.)**");

	assert.throws(() => generateRuleContractMarkdown(driftedRule), /state-observe.*Impact declaration matching frontmatter/i);

	const sections = parseSections(
		[
			"# 섹션",
			"",
			"## 1. Ownership and Boundaries (ownership)",
			"**Impact:** CRITICAL",
			"**Description:** 첫 줄에서 끊고",
			"다음 줄로 이어 쓴다.",
		].join("\n"),
	);

	assert.equal(sections[0]?.description, "첫 줄에서 끊고 다음 줄로 이어 쓴다.");
});

test("generated rule contract rejects missing boundaries and oversized normative prefixes", () => {
	const missingBoundaryRule = createRoutingDocument().rules[0];
	missingBoundaryRule.body = "## Observe State\n\nNormative text without an example boundary.";
	assert.throws(() => generateRuleContractMarkdown(missingBoundaryRule), /state-observe.*Incorrect.*boundary/i);

	const indentedMarkerRule = createRoutingDocument().rules[0];
	indentedMarkerRule.body =
		"## Observe State\n\n**Impact: HIGH (State impact.)**\n\nNormative guidance.\n\n    **Incorrect**\n\n    **Correct**";
	assert.throws(() => generateRuleContractMarkdown(indentedMarkerRule), /state-observe.*Incorrect.*boundary/i);

	const unfencedExamplesRule = createRoutingDocument().rules[0];
	unfencedExamplesRule.body = "## Observe State\n\n**Impact: HIGH (State impact.)**\n\nNormative guidance.\n\n**Incorrect**\n\n**Correct**";
	assert.throws(() => generateRuleContractMarkdown(unfencedExamplesRule), /state-observe.*Incorrect.*fenced example/i);

	const correctOnlyRule = createRoutingDocument().rules[0];
	correctOnlyRule.impact = "MEDIUM";
	correctOnlyRule.body =
		'## Observe State\n\n**Impact: MEDIUM (State impact.)**\n\nNormative guidance.\n\n**Correct (설정을 고정합니다):**\n\n```json\n{"linter": true}\n```';
	const correctOnlyContract = generateRuleContractMarkdown(correctOnlyRule);
	assert.match(correctOnlyContract, /\*\*Correct \(설정을 고정합니다\):\*\*/);
	assert.match(correctOnlyContract, /```json\n\{"linter": true\}\n```/);
	assert.doesNotMatch(correctOnlyContract, /Incorrect/);

	const misspelledCriticalRule = createRoutingDocument().rules[2];
	misspelledCriticalRule.impact = "CRITCAL";
	misspelledCriticalRule.body = misspelledCriticalRule.body.replace("Impact: CRITICAL", "Impact: CRITCAL");
	assert.throws(() => generateRuleContractMarkdown(misspelledCriticalRule), /composition-first.*unsupported impact.*CRITCAL/i);

	const conflictingImpactRule = createRoutingDocument().rules[0];
	conflictingImpactRule.body =
		"## Observe State\n\n**Impact: HIGH (State impact.)**\n\n**Impact: LOW (Conflicting impact.)**\n\nNormative guidance.\n\n**Incorrect**\n\n```ts\nconst bad = true;\n```\n\n**Correct**\n\n```ts\nconst good = true;\n```";
	assert.throws(() => generateRuleContractMarkdown(conflictingImpactRule), /state-observe.*exactly one Impact declaration/i);

	const emptyExamplesRule = createRoutingDocument().rules[0];
	emptyExamplesRule.body =
		"## Observe State\n\n**Impact: HIGH (State impact.)**\n\nNormative guidance.\n\n**Incorrect**\n\n```ts\n```\n\n**Correct**\n\n```ts\n```";
	assert.throws(() => generateRuleContractMarkdown(emptyExamplesRule), /state-observe.*Incorrect.*non-whitespace content/i);
});

test("critical contracts require the full source while non-critical contracts reject prose hidden after examples", () => {
	const criticalRule = createRoutingDocument().rules[2];
	criticalRule.body =
		"## First Composition\n\n**Impact: CRITICAL (First impact.)**\n\nKeep the critical boundary.\n\n**Incorrect**\n\n```ts\nconst bad = true;\n```\n\n**Correct**\n\n```ts\nconst good = true;\n```";
	const criticalContract = generateRuleContractMarkdown(criticalRule);
	assert.match(criticalContract, /CRITICAL/);
	assertMentions(
		criticalContract,
		["Requires selected:", "state-observe", "typescript/types-reuse-contracts", "함께 적용"],
		"criticalContract",
	);
	assert.match(criticalContract, /must read.*\[full rule\]\(\.\.\/rules\/composition-first\.md\)/i);
	assert.doesNotMatch(criticalContract, /hidden body/);

	const hiddenNormRule = createRoutingDocument().rules[0];
	hiddenNormRule.body = [
		"## Observe State",
		"",
		"**Impact: HIGH (State impact.)**",
		"",
		"Visible normative contract.",
		"",
		"**Incorrect:**",
		"",
		"```ts",
		"const bad = true;",
		"```",
		"",
		"This normative sentence must not be hidden after the first example.",
		"",
		"**Correct:**",
		"",
		"```ts",
		"const good = true;",
		"```",
	].join("\n");
	assert.throws(() => generateRuleContractMarkdown(hiddenNormRule), /state-observe.*prose.*after.*Incorrect/i);
});

test("generated contracts use canonical requiresSelected target order", () => {
	const rule = createRoutingDocument().rules[2];
	rule.requiresSelected = ["typescript/types-reuse-contracts", "state-observe"];
	rule.body =
		"## First Composition\n\n**Impact: CRITICAL (First impact.)**\n\nKeep the critical boundary.\n\n**Incorrect**\n\n```ts\nconst bad = true;\n```\n\n**Correct**\n\n```ts\nconst good = true;\n```";

	const contract = generateRuleContractMarkdown(rule);
	const crossSkillOffset = contract.indexOf("typescript/types-reuse-contracts");
	const localOffset = contract.indexOf("state-observe");

	assert.ok(crossSkillOffset >= 0);
	assert.ok(localOffset >= 0);
	assert.ok(localOffset < crossSkillOffset, "contract targets must use deterministic code-point order");
});

test("non-critical contracts support every documented impact level", () => {
	const mediumImpactRule = createRoutingDocument().rules[0];
	mediumImpactRule.impact = "MEDIUM";
	mediumImpactRule.impactDescription = "Medium impact.";
	mediumImpactRule.body =
		"## Observe State\n\n**Impact: MEDIUM (Medium impact.)**\n\nKeep the medium-impact contract.\n\n**Incorrect**\n\n```ts\nconst bad = true;\n```\n\n**Correct**\n\n```ts\nconst good = true;\n```\n\n**Correct**\n\n```ts\nconst alsoGood = true;\n```\n";

	const mediumContract = generateRuleContractMarkdown(mediumImpactRule);
	assert.match(mediumContract, /\*\*Impact: MEDIUM \(Medium impact\.\)\*\*/);
	assert.match(mediumContract, /\*\*Incorrect\*\*[\s\S]*const bad = true;[\s\S]*\*\*Correct\*\*[\s\S]*const good = true;/);
	assert.doesNotMatch(mediumContract, /alsoGood/);

	const highImpactRule = createRoutingDocument().rules[0];
	highImpactRule.impact = "HIGH";
	highImpactRule.impactDescription = "High impact.";
	highImpactRule.body = mediumImpactRule.body.replace("Impact: MEDIUM (Medium impact.)", "Impact: HIGH (High impact.)");

	const highContract = generateRuleContractMarkdown(highImpactRule);
	assert.match(highContract, /HIGH rule: must read the \[full rule\]/);
	assert.doesNotMatch(highContract, /const bad = true/);
});

test("routing digest covers every routing field and ignores unsorted input order", () => {
	const sourceDocument = createRoutingDocument();
	const sourceDigest = readRoutingDigest(generateRulesIndexMarkdown(sourceDocument, directCompanions));
	const reversedDocument = structuredClone(sourceDocument);
	reversedDocument.sections.reverse();
	reversedDocument.rules.reverse();

	for (const rule of reversedDocument.rules) {
		rule.requiresSelected.reverse();
		rule.reviewWith.reverse();
		rule.tags.reverse();
	}

	const reversedCompanions = structuredClone(directCompanions).reverse();

	assert.equal(
		generateRulesIndexMarkdown(reversedDocument, reversedCompanions),
		generateRulesIndexMarkdown(sourceDocument, directCompanions),
	);

	const mutations: [string, (document: LoadedSkillDocument, companions: SkillCompanion[]) => void][] = [
		[
			"skill name",
			(document) => {
				document.skillName = "react-v2";
			},
		],
		[
			"metadata title",
			(document) => {
				document.metadata.title = "React Convention v2";
			},
		],
		[
			"appliesWhen",
			(document) => {
				document.rules[0].appliesWhen = "A changed routing condition.";
			},
		],
		[
			"requiresSelected",
			(document) => {
				document.rules[0].requiresSelected.push("composition-second");
			},
		],
		[
			"requiredOnCompletion",
			(document) => {
				document.rules[0].requiredOnCompletion = false;
			},
		],
		[
			"reviewWith",
			(document) => {
				document.rules[2].reviewWith.push("composition-second");
			},
		],
		[
			"rule title",
			(document) => {
				document.rules[0].title = "Changed State Title";
			},
		],
		[
			"rule stable id",
			(document) => {
				document.rules[0].fileName = "state-observe-v2.md";
			},
		],
		[
			"rule section assignment",
			(document) => {
				document.rules[0].prefix = "composition";
			},
		],
		[
			"rule impact",
			(document) => {
				document.rules[0].impact = "CRITICAL";
			},
		],
		[
			"tags",
			(document) => {
				document.rules[0].tags.push("changed");
			},
		],
		[
			"full rule body",
			(document) => {
				document.rules[0].body = "## Observe State\n\nChanged guidance.\n\n**Incorrect** changed\n\n**Correct** changed";
			},
		],
		[
			"section order",
			(document) => {
				document.sections[0].order = 3;
			},
		],
		[
			"section title",
			(document) => {
				document.sections[0].title = "State Ownership";
			},
		],
		[
			"section prefix",
			(document) => {
				document.sections[0].prefix = "state-v2";
				document.rules[0].prefix = "state-v2";
			},
		],
		[
			"section impact",
			(document) => {
				document.sections[0].impact = "CRITICAL";
			},
		],
		[
			"metadata version",
			(document) => {
				document.metadata.version = "2.0.1";
			},
		],
		[
			"companion mode",
			(_document, companions) => {
				companions[0].mode = "conditional";
			},
		],
		[
			"companion skill",
			(_document, companions) => {
				companions[0].skill = "typescript-v2";
			},
		],
		[
			"companion condition",
			(_document, companions) => {
				companions[1].appliesWhen = "Changing stylesheet ownership.";
			},
		],
	];

	for (const [label, mutate] of mutations) {
		const document = structuredClone(sourceDocument);
		const companions = structuredClone(directCompanions);
		mutate(document, companions);
		assert.notEqual(readRoutingDigest(generateRulesIndexMarkdown(document, companions)), sourceDigest, label);
	}

	const nonRoutingDocument = structuredClone(sourceDocument);
	nonRoutingDocument.metadata.organization = "Changed Team";
	nonRoutingDocument.metadata.abstract = "Changed abstract.";
	nonRoutingDocument.metadata.date = "2099-01-01";
	nonRoutingDocument.metadata.references = ["https://example.com/reference"];
	nonRoutingDocument.sections[0].description = "Changed section description.";
	nonRoutingDocument.rules[0].impactDescription = "Changed impact explanation.";
	assert.equal(
		readRoutingDigest(generateRulesIndexMarkdown(nonRoutingDocument, structuredClone(directCompanions))),
		sourceDigest,
		"non-routing metadata fields must not invalidate the routing digest",
	);
});

test("routing digest explicitly binds the RULES_INDEX renderer version", async () => {
	const routingSource = await readFile(path.join(packageDir, "src/routing.ts"), "utf8");

	assert.match(routingSource, /const rulesIndexRendererVersion = \d+;/);
	assert.match(routingSource, /JSON\.stringify\(\{[\s\S]*rulesIndexRendererVersion,[\s\S]*contractRendererVersion,/);
});

test("rule index escapes hostile display text and encodes safe path segments", () => {
	const document = createRoutingDocument();
	document.skillName = "react_v2.preview@team";
	document.metadata.title = "React [Core](https://evil.example) # `Guide`";
	document.sections[0].title = "State [Owner](https://evil.example)";
	document.sections[0].impact = "HIGH `priority`";
	document.rules[0].fileName = "state-observe@v2.md";
	document.rules[0].title = "Observe ](https://evil.example) *State*";
	document.rules[0].appliesWhen = "When [state](https://evil.example) or *markup* changes | completionGate.";
	const companions: SkillCompanion[] = [
		{skill: "typescript_v2.preview@team", mode: "conditional", appliesWhen: "When [types](https://evil.example) or `contracts` change."},
	];

	const markdown = generateRulesIndexMarkdown(document, companions);

	assert.doesNotMatch(markdown, /\]\(https:\/\/evil\.example\)/);
	assert.match(markdown, /react_v2\.preview@team/);
	assert.match(markdown, /\.\.\/typescript_v2\.preview%40team\/SKILL\.md/);
	assert.match(markdown, /state-observe@v2/);
	assert.match(markdown, /\\\[Core\\\]\\\(https:\/\/evil\.example\\\)/);
	assert.match(markdown, /When \\\[state\\\]\\\(https:\/\/evil\.example\\\) or \\\*markup\\\* changes \\\| completionGate\./);
	assert.doesNotMatch(markdown, /changes \| completionGate\. \|/);
});

test("rule index rejects unsafe skill names and routing identifiers", () => {
	const invalidCases: [string, (document: LoadedSkillDocument) => void][] = [
		[
			"skill name",
			(document) => {
				document.skillName = "react](unsafe";
			},
		],
		[
			"rule stable id",
			(document) => {
				document.rules[0].fileName = "state unsafe.md";
			},
		],
		[
			"section prefix",
			(document) => {
				document.sections[0].prefix = "state unsafe";
			},
		],
		[
			"tag",
			(document) => {
				document.rules[0].tags = ["unsafe`tag"];
			},
		],
		[
			"reviewWith",
			(document) => {
				document.rules[2].reviewWith = ["unsafe]target"];
			},
		],
	];

	for (const [label, mutate] of invalidCases) {
		const document = createRoutingDocument();
		mutate(document);
		assert.throws(() => generateRulesIndexMarkdown(document, directCompanions), /invalid.*(skill name|routing|stable|identifier)/i, label);
	}

	assert.throws(
		() => generateRulesIndexMarkdown(createRoutingDocument(), [{skill: "unsafe companion", mode: "required"}]),
		/companion routing skill name.*invalid routing identifier/i,
	);
});

test("progressive validation rejects an unsafe routing prefix even when its section is empty", async () => {
	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "owner", {
			sections: [
				{order: 1, title: "Fixture Rules", prefix: "fixture", impact: "HIGH"},
				{order: 2, title: "Unused Rules", prefix: "unsafe prefix", impact: "HIGH"},
			],
			rules: [{appliesWhen: "Editing fixture code."}],
		});

		await assert.rejects(() => validateSkill(buildSkillPaths("owner", skillRootDir)), /section prefix.*invalid routing identifier/i);
	});
});

test("rule index rejects duplicate IDs and missing or duplicate section assignments", () => {
	const duplicateIdDocument = createRoutingDocument();
	duplicateIdDocument.rules[1].fileName = duplicateIdDocument.rules[0].fileName;
	assert.throws(() => generateRulesIndexMarkdown(duplicateIdDocument, directCompanions), /duplicate.*stable.*id/i);

	const missingAssignmentDocument = createRoutingDocument();
	missingAssignmentDocument.rules[0].prefix = "missing";
	assert.throws(() => generateRulesIndexMarkdown(missingAssignmentDocument, directCompanions), /assigned exactly once.*state-observe/i);

	const duplicateAssignmentDocument = createRoutingDocument();
	duplicateAssignmentDocument.sections.push({
		order: 3,
		title: "Duplicate State",
		titleKo: "중복 상태",
		lead: "",
		prefix: "state",
		impact: "HIGH",
		description: "Duplicate assignment.",
	});
	assert.throws(() => generateRulesIndexMarkdown(duplicateAssignmentDocument, directCompanions), /assigned exactly once.*state-observe/i);
});

test("temporary progressive build and stale check are deterministic without repository writes", async () => {
	const realSkillStatusBefore = readRealSkillGitStatus();

	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "leaf", {rules: [{appliesWhen: "Editing leaf code.", bodyMarker: "LEAF_BODY_MARKER"}]});
		await writeSkillFixture(skillRootDir, "dependency", {
			metadata: {companions: [{skill: "leaf", mode: "required"}]},
			rules: [{appliesWhen: "Editing dependency code.", bodyMarker: "DEPENDENCY_BODY_MARKER"}],
		});
		await writeSkillFixture(skillRootDir, "owner", {
			metadata: {companions: [{skill: "dependency", mode: "conditional", appliesWhen: "Editing dependency-facing code."}]},
			sections: [
				{order: 2, title: "State", prefix: "state", impact: "HIGH"},
				{order: 1, title: "Composition", prefix: "composition", impact: "CRITICAL"},
			],
			rules: [
				{
					fileName: "state-watch.md",
					title: "Watch State",
					impact: "MEDIUM",
					appliesWhen: "Watching fixture state.",
					bodyMarker: "STATE_BODY_MARKER",
				},
				{
					fileName: "composition-owner.md",
					title: "Own Composition",
					impact: "MEDIUM",
					appliesWhen: "Changing fixture composition.",
					reviewWith: ["state-watch"],
					bodyMarker: "COMPOSITION_BODY_MARKER",
				},
			],
		});

		const ownerPaths = buildSkillPaths("owner", skillRootDir);
		const dependencyPaths = buildSkillPaths("dependency", skillRootDir);
		const leafPaths = buildSkillPaths("leaf", skillRootDir);
		assert.equal(await isBuildableSkill("owner", skillRootDir), true);
		await assert.rejects(() => checkGeneratedSkill(ownerPaths), /owner.*missing.*RULES_INDEX\.md/i);

		const buildLogs = await captureConsoleLogs(async () => {
			await buildSkill(leafPaths);
			await buildSkill(dependencyPaths);
			await buildSkill(ownerPaths);
		});

		assert.deepEqual(buildLogs, [
			"Wrote RULES_INDEX.md",
			"Wrote contracts (1)",
			"Wrote RULES_INDEX.md",
			"Wrote contracts (1)",
			"Wrote RULES_INDEX.md",
			"Wrote contracts (2)",
		]);
		await access(ownerPaths.rulesIndexPath);
		assert.deepEqual((await readdir(ownerPaths.ruleContractsDir)).sort(), ["composition-owner.md", "state-watch.md"]);
		const ownerContract = await readFile(path.join(ownerPaths.ruleContractsDir, "composition-owner.md"), "utf8");
		assert.match(ownerContract, /COMPOSITION_BODY_MARKER/);
		assert.match(ownerContract, /\*\*Incorrect[\s\S]*\*\*Correct/);

		const firstIndex = await readFile(ownerPaths.rulesIndexPath, "utf8");
		assert.match(firstIndex, /`dependency` \(`conditional`\)/);
		assert.doesNotMatch(firstIndex, /`leaf` \(`/);
		assert.doesNotMatch(firstIndex, /Fixture Rule|leaf\/rules|dependency\/rules/);

		const beforeCheckSnapshot = await readFileTreeSnapshot(skillRootDir);
		await checkGeneratedSkill(ownerPaths);
		const checkedSnapshot = await readFileTreeSnapshot(skillRootDir);
		assert.deepEqual(checkedSnapshot, beforeCheckSnapshot, "generated-output checks must never mutate files");
		await rm(dependencyPaths.rulesIndexPath);
		await assert.rejects(() => checkGeneratedSkill(ownerPaths), /dependency.*missing generated RULES_INDEX\.md/i);
		await mkdir(dependencyPaths.rulesIndexPath);
		await assert.rejects(() => checkGeneratedSkill(ownerPaths), /generated file.*regular file.*dependency.*RULES_INDEX\.md/i);
		await rm(dependencyPaths.rulesIndexPath, {recursive: true});
		await captureConsoleLogs(async () => buildSkill(dependencyPaths));
		await checkGeneratedSkill(ownerPaths);
		const rulePath = path.join(ownerPaths.rulesDir, "composition-owner.md");
		const ruleSource = await readFile(rulePath, "utf8");
		await writeFile(rulePath, ruleSource.replace("Changing fixture composition.", "Changing fixture composition ownership."), "utf8");
		await assert.rejects(() => checkGeneratedSkill(ownerPaths), /owner.*stale.*RULES_INDEX\.md/i);
		assert.equal(await readFile(ownerPaths.rulesIndexPath, "utf8"), firstIndex);

		const firstRebuildLogs = await captureConsoleLogs(async () => {
			await buildSkill(ownerPaths);
		});
		assert.deepEqual(firstRebuildLogs, ["Wrote RULES_INDEX.md", "Wrote contracts (2)"]);
		await checkGeneratedSkill(ownerPaths);
		const rebuiltIndex = await readFile(ownerPaths.rulesIndexPath, "utf8");
		assert.notEqual(rebuiltIndex, firstIndex);
		const secondRebuildLogs = await captureConsoleLogs(async () => {
			await buildSkill(ownerPaths);
		});
		assert.deepEqual(secondRebuildLogs, ["Wrote RULES_INDEX.md", "Wrote contracts (2)"]);
		assert.equal(await readFile(ownerPaths.rulesIndexPath, "utf8"), rebuiltIndex);
		assert.notDeepEqual(
			await readFileTreeSnapshot(skillRootDir),
			checkedSnapshot,
			"only the intentional source mutation and rebuild may change fixture bytes",
		);
	});

	assert.equal(readRealSkillGitStatus(), realSkillStatusBefore);
});

test("generated checks reject missing, stale, and unexpected compact contracts", async (context) => {
	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "owner", {rules: [{appliesWhen: "Editing owner code.", bodyMarker: "OWNER_CONTRACT"}]});
		const ownerPaths = buildSkillPaths("owner", skillRootDir);
		await captureConsoleLogs(async () => buildSkill(ownerPaths));
		const contractPath = path.join(ownerPaths.ruleContractsDir, "fixture-rule-1.md");

		await rm(contractPath);
		await assert.rejects(() => checkGeneratedSkill(ownerPaths), /owner.*missing.*contract.*fixture-rule-1/i);
		await captureConsoleLogs(async () => buildSkill(ownerPaths));
		await writeFile(contractPath, "STALE CONTRACT\n", "utf8");
		await assert.rejects(() => checkGeneratedSkill(ownerPaths), /owner.*stale.*contract.*fixture-rule-1/i);
		await captureConsoleLogs(async () => buildSkill(ownerPaths));
		await writeFile(path.join(ownerPaths.ruleContractsDir, "unexpected.md"), "UNEXPECTED\n", "utf8");
		await assert.rejects(() => checkGeneratedSkill(ownerPaths), /owner.*unexpected.*contract.*unexpected/i);
		await captureConsoleLogs(async () => buildSkill(ownerPaths));
		assert.deepEqual(await readdir(ownerPaths.ruleContractsDir), ["fixture-rule-1.md"]);
		await checkGeneratedSkill(ownerPaths);

		const relocatedIndexPath = path.join(skillRootDir, "relocated-owner-index.md");
		await rename(ownerPaths.rulesIndexPath, relocatedIndexPath);
		if (!(await createSymlinkOrSkip({context, targetPath: relocatedIndexPath, linkPath: ownerPaths.rulesIndexPath, type: "file"}))) return;

		await assert.rejects(() => checkGeneratedSkill(ownerPaths), /generated file.*regular file.*symlink/i);
	});
});

test("generated checks validate the progressive companion closure and reject companion symlinks", async (context) => {
	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "dependency", {rules: [{appliesWhen: "Editing dependency code."}]});
		await writeSkillFixture(skillRootDir, "owner", {
			metadata: {companions: [{skill: "dependency", mode: "required"}]},
			rules: [{appliesWhen: "Editing owner code."}],
		});
		const dependencyPaths = buildSkillPaths("dependency", skillRootDir);
		const ownerPaths = buildSkillPaths("owner", skillRootDir);
		await captureConsoleLogs(async () => buildSkill(dependencyPaths));
		await captureConsoleLogs(async () => buildSkill(ownerPaths));

		await rm(path.join(dependencyPaths.ruleContractsDir, "fixture-rule-1.md"));
		await assert.rejects(() => checkGeneratedSkill(ownerPaths), /dependency.*missing.*contract.*fixture-rule-1/i);
		await captureConsoleLogs(async () => buildSkill(dependencyPaths));

		const relocatedIndexPath = path.join(skillRootDir, "relocated-dependency-index.md");
		await rename(dependencyPaths.rulesIndexPath, relocatedIndexPath);
		if (!(await createSymlinkOrSkip({context, targetPath: relocatedIndexPath, linkPath: dependencyPaths.rulesIndexPath, type: "file"}))) {
			return;
		}

		await assert.rejects(() => checkGeneratedSkill(ownerPaths), /generated file.*regular file.*symlink/i);
	});
});

test("owners require a readable SKILL.md in every companion", async () => {
	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "dependency", {withEntrypoint: false});
		await writeSkillFixture(skillRootDir, "owner", {
			metadata: {companions: [{skill: "dependency", mode: "required"}]},
			rules: [{appliesWhen: "Editing owner code."}],
		});

		await assert.rejects(() => validateSkill(buildSkillPaths("owner", skillRootDir)), /dependency.*missing.*SKILL\.md/i);
	});
});

test("build renders and prepares every output before replacing existing generated files", async () => {
	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "owner", {rules: [{appliesWhen: "Editing owner code.", body: EmptyExampleBody}]});
		const ownerPaths = buildSkillPaths("owner", skillRootDir);
		await writeFile(ownerPaths.rulesIndexPath, "ORIGINAL INDEX\n", "utf8");

		await assert.rejects(() => buildSkill(ownerPaths), /Incorrect.*non-whitespace content/i);
		assert.equal(await readFile(ownerPaths.rulesIndexPath, "utf8"), "ORIGINAL INDEX\n");
	});

	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "owner", {rules: [{appliesWhen: "Editing owner code."}]});
		const ownerPaths = buildSkillPaths("owner", skillRootDir);
		await mkdir(ownerPaths.rulesIndexPath);

		await assert.rejects(() => buildSkill(ownerPaths), /(regular file|directory|EISDIR)/i);
	});
});

test("strict rule frontmatter accepts only documented scalar keys", () => {
	const source = [
		"---",
		"title: 'Rule: title'",
		"impact: HIGH",
		"impactDescription: Keep: the first-colon scalar behavior.",
		"appliesWhen: Editing a matching owner.",
		"requiresSelected: local-rule, typescript/cross-rule",
		"requiredOnCompletion: true",
		"reviewWith: local-rule, typescript/cross-rule",
		"tags: one, two",
		"",
		"---",
		"## Rule",
	].join("\n");

	assert.deepEqual(parseFrontmatter(source).frontmatter, {
		title: "Rule: title",
		impact: "HIGH",
		impactDescription: "Keep: the first-colon scalar behavior.",
		appliesWhen: "Editing a matching owner.",
		requiresSelected: "local-rule, typescript/cross-rule",
		requiredOnCompletion: "true",
		reviewWith: "local-rule, typescript/cross-rule",
		tags: "one, two",
	});
});

test("strict rule frontmatter strips only matching quote pairs without corrupting apostrophes", () => {
	assert.equal(parseFrontmatter('---\ntitle: "Quoted title"\n---\n## Rule').frontmatter.title, "Quoted title");
	assert.equal(parseFrontmatter("---\ntitle: 'Single quoted'\n---\n## Rule").frontmatter.title, "Single quoted");
	assert.equal(parseFrontmatter("---\ntitle: owners'\n---\n## Rule").frontmatter.title, "owners'");
	assert.throws(() => parseFrontmatter('---\ntitle: "unclosed\n---\n## Rule'), /unmatched quoted scalar.*title/i);
	assert.throws(() => parseFrontmatter("---\ntitle: \"mismatch'\n---\n## Rule"), /unmatched quoted scalar.*title/i);
});

test("strict rule frontmatter rejects malformed, duplicate, unknown, and unmatched input", () => {
	assert.throws(() => parseFrontmatter("---\ntitle: A\n continued\n---\n## A"), /Invalid frontmatter line/);
	assert.throws(() => parseFrontmatter("---\n title: A\n---\n## A"), /Invalid frontmatter line/);
	assert.throws(() => parseFrontmatter("---\n\timpact: HIGH\n---\n## A"), /Invalid frontmatter line/);
	assert.throws(() => parseFrontmatter("---\ntitle: A\ntitle: B\n---\n## A"), /Duplicate frontmatter key/);
	assert.throws(() => parseFrontmatter("---\ntitle: A\nunknown: B\n---\n## A"), /Unknown frontmatter key/);
	assert.throws(() => parseFrontmatter("---\ntitle: A\n## A"), /frontmatter block/i);
});

test("readSkillRules parses routing target arrays and the completion gate", async () => {
	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "owner", {
			rules: [
				{
					appliesWhen: "Editing the fixture.",
					requiredOnCompletion: true,
					requiresSelected: ["fixture-required"],
					reviewWith: ["fixture-peer"],
					tags: ["one", "two"],
				},
			],
		});
		const [rule] = await readSkillRules(buildSkillPaths("owner", skillRootDir));

		assert.deepEqual(rule?.tags, ["one", "two"]);
		assert.deepEqual(rule?.requiresSelected, ["fixture-required"]);
		assert.equal(rule?.requiredOnCompletion, true);
		assert.deepEqual(rule?.reviewWith, ["fixture-peer"]);
		assert.equal(rule?.appliesWhen, "Editing the fixture.");
	});
});

test("readSkillRules rejects a non-boolean completion gate", async () => {
	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "owner", {
			rules: [
				{
					frontmatter: [
						"title: Fixture Rule",
						"impact: HIGH",
						"impactDescription: Fixture impact.",
						"appliesWhen: Editing the fixture.",
						"requiredOnCompletion: yes",
						"tags: fixture",
					].join("\n"),
				},
			],
		});

		await assert.rejects(() => readSkillRules(buildSkillPaths("owner", skillRootDir)), /requiredOnCompletion.*true or false/i);
	});
});

test("skill paths expose fixture-root-aware progressive generated and eval files", () => {
	const fixtureRoot = path.join(tmpdir(), "fixture-skill-root");
	const paths = buildSkillPaths("react", fixtureRoot);
	assert.equal(paths.skillDir, path.join(fixtureRoot, "react"));
	assert.equal(paths.rulesIndexPath, path.join(paths.skillDir, "RULES_INDEX.md"));
	assert.equal(paths.ruleContractsDir, path.join(paths.skillDir, "contracts"));
	assert.equal(paths.routingEvalsPath, path.join(paths.skillDir, "routing-evals.json"));
});

test("skill discovery and buildability checks stay inside the provided fixture root", async () => {
	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "zeta");
		await writeSkillFixture(skillRootDir, "alpha");

		assert.deepEqual(await listSkillNames(skillRootDir), ["alpha", "zeta"]);
		assert.equal(await isBuildableSkill("alpha", skillRootDir), true);
		assert.equal(await isBuildableSkill("react", skillRootDir), false);
	});
});

test("skill directory symlinks cannot escape the configured root or receive generated writes", async (context) => {
	await withFixtureRoot(async (skillRootDir) => {
		const outsideRootDir = await createFixtureRoot();

		try {
			await writeSkillFixture(outsideRootDir, "owner", {rules: [{appliesWhen: "Editing owner code."}]});
			const outsideSkillDir = path.join(outsideRootDir, "owner");
			if (!(await createSymlinkOrSkip({context, targetPath: outsideSkillDir, linkPath: path.join(skillRootDir, "owner"), type: "dir"}))) {
				return;
			}

			const escapedPaths = buildSkillPaths("owner", skillRootDir);

			assert.equal(await isBuildableSkill("owner", skillRootDir), false);
			await assert.rejects(() => buildSkill(escapedPaths), /skill.*real directory.*symlink/i);
			await assert.rejects(() => checkGeneratedSkill(escapedPaths), /skill.*real directory.*symlink/i);
			await assert.rejects(() => validateSkill(escapedPaths), /skill.*real directory.*symlink/i);
			await assert.rejects(() => access(path.join(outsideSkillDir, "RULES_INDEX.md")), /ENOENT/);
			await assert.rejects(() => access(path.join(outsideSkillDir, "contracts")), /ENOENT/);
		} finally {
			await rm(outsideRootDir, {recursive: true, force: true});
		}
	});
});

test("skill root symlinks fail discovery instead of becoming a successful all-skill no-op", async (context) => {
	const realSkillRootDir = await createFixtureRoot();
	const linkParentDir = await createFixtureRoot();
	const linkedSkillRootDir = path.join(linkParentDir, "linked-skills");

	try {
		await writeSkillFixture(realSkillRootDir, "owner");
		if (!(await createSymlinkOrSkip({context, targetPath: realSkillRootDir, linkPath: linkedSkillRootDir, type: "dir"}))) return;

		await assert.rejects(() => listSkillNames(linkedSkillRootDir), /skill root.*real directory.*symlink/i);
	} finally {
		await rm(realSkillRootDir, {recursive: true, force: true});
		await rm(linkParentDir, {recursive: true, force: true});
	}
});

test("skill paths reject unsafe names before constructing paths", () => {
	const fixtureRoot = path.join(tmpdir(), "fixture-skill-root");
	assert.equal(buildSkillPaths("react_v2.preview@team", fixtureRoot).skillDir, path.join(fixtureRoot, "react_v2.preview@team"));
	assert.equal(buildSkillPaths("공통 규칙", fixtureRoot).skillDir, path.join(fixtureRoot, "공통 규칙"));
	const invalidNames = [
		"",
		" react",
		"react ",
		".",
		"..",
		"../outside",
		"nested/react",
		"nested\\react",
		path.resolve(fixtureRoot, "outside"),
	] as const;

	for (const invalidName of invalidNames) {
		assert.throws(() => buildSkillPaths(invalidName, fixtureRoot), /invalid skill name/i, invalidName);
	}
});

test("progressive skills reject Unicode or internal-space routing names", async () => {
	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "리액트 규칙", {rules: [{appliesWhen: "Editing progressive code."}]});

		await assert.rejects(() => validateSkill(buildSkillPaths("리액트 규칙", skillRootDir)), /skill name.*invalid routing identifier/i);
	});

	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "타입 규칙", {rules: [{appliesWhen: "Editing type code."}]});
		await writeSkillFixture(skillRootDir, "owner", {
			metadata: {companions: [{skill: "타입 규칙", mode: "required"}]},
			rules: [{appliesWhen: "Editing owner code."}],
		});

		await assert.rejects(() => validateSkill(buildSkillPaths("owner", skillRootDir)), /companion.*타입 규칙.*invalid routing identifier/i);
	});
});

test("progressive metadata requires a boolean mode and mutually exclusive dependency declarations", async () => {
	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "owner", {
			metadata: {progressiveDisclosure: "yes"},
			rules: [{appliesWhen: "Editing the fixture."}],
		});
		await assert.rejects(() => validateSkill(buildSkillPaths("owner", skillRootDir)), /progressiveDisclosure.*no longer supported/i);
	});

	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "dependency");
		await writeSkillFixture(skillRootDir, "owner", {metadata: {extends: ["dependency"]}, rules: [{appliesWhen: "Editing the fixture."}]});
		await assert.rejects(() => validateSkill(buildSkillPaths("owner", skillRootDir)), /extends.*no longer supported/i);
	});
});

test("companion contracts reject invalid shapes and preserve required versus conditional semantics", async () => {
	const invalidCases = [
		{metadata: {companions: "dependency"}, expected: /companions.*array.*objects/i},
		{metadata: {companions: ["dependency"]}, expected: /companion.*object/i},
		{metadata: {companions: [{skill: "dependency", mode: "conditional"}]}, expected: /conditional companion.*appliesWhen/i},
		{
			metadata: {companions: [{skill: "dependency", mode: "conditional", appliesWhen: `line one\nline two`}]},
			expected: /conditional companion.*appliesWhen.*one-line.*160/i,
		},
		{
			metadata: {companions: [{skill: "dependency", mode: "conditional", appliesWhen: "x".repeat(161)}]},
			expected: /conditional companion.*appliesWhen.*one-line.*160/i,
		},
		{
			metadata: {companions: [{skill: "dependency", mode: "required", appliesWhen: "Always."}]},
			expected: /required companion.*must not.*appliesWhen/i,
		},
		{metadata: {companions: [{skill: "dependency", mode: "sometimes"}]}, expected: /companion.*mode.*required.*conditional/i},
		{metadata: {companions: [{skill: "", mode: "required"}]}, expected: /companion.*non-empty skill/i},
		{
			metadata: {
				companions: [
					{skill: "dependency", mode: "required"},
					{skill: "dependency", mode: "required"},
				],
			},
			expected: /companions.*duplicates/i,
		},
	] as const;

	for (const invalidCase of invalidCases) {
		await withFixtureRoot(async (skillRootDir) => {
			await writeSkillFixture(skillRootDir, "dependency");
			await writeSkillFixture(skillRootDir, "owner", {metadata: invalidCase.metadata});
			await assert.rejects(() => validateSkill(buildSkillPaths("owner", skillRootDir)), invalidCase.expected);
		});
	}
});

test("validation rejects missing companions and validates fixture companions without repository fallback", async () => {
	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "owner", {metadata: {companions: [{skill: "typescript", mode: "required"}]}});
		await assert.rejects(
			() => readResolvedSkillDocuments(buildSkillPaths("owner", skillRootDir)),
			/Companion skill "typescript" referenced by "owner" is not buildable/,
		);
		await assert.rejects(
			() => validateSkill(buildSkillPaths("owner", skillRootDir)),
			/Missing companion skill "typescript" referenced by "owner"|Companion skill "typescript" referenced by "owner" is not buildable/,
		);
	});
});

test("direct document resolution enforces the complete dependency contract", async () => {
	const invalidCases = [
		{metadata: {companions: [{skill: "dependency", mode: "sometimes"}]}, expected: /mode.*required.*conditional/i},
		{metadata: {companions: [{skill: "dependency", mode: "conditional"}]}, expected: /conditional companion.*appliesWhen/i},
		{
			metadata: {companions: [{skill: "dependency", mode: "required", appliesWhen: "Always."}]},
			expected: /required companion.*must not.*appliesWhen/i,
		},
		{
			metadata: {
				companions: [
					{skill: "dependency", mode: "required"},
					{skill: "dependency", mode: "required"},
				],
			},
			expected: /companions.*duplicates/i,
		},
		{metadata: {companions: [{skill: "", mode: "required"}]}, expected: /invalid skill name/i},
		{metadata: {companions: [{skill: " dependency", mode: "required"}]}, expected: /invalid skill name/i},
		{metadata: {companions: [{skill: ".", mode: "required"}]}, expected: /invalid skill name/i},
		{metadata: {companions: [{skill: "..", mode: "required"}]}, expected: /invalid skill name/i},
		{metadata: {companions: [{skill: "../outside", mode: "required"}]}, expected: /invalid skill name/i},
		{metadata: {companions: [{skill: "nested/dependency", mode: "required"}]}, expected: /invalid skill name/i},
		{metadata: {companions: [{skill: "nested\\dependency", mode: "required"}]}, expected: /invalid skill name/i},
		{metadata: {companions: [{skill: path.resolve(tmpdir(), "dependency"), mode: "required"}]}, expected: /invalid skill name/i},
		{metadata: {extends: ["dependency"]}, expected: /extends.*no longer supported/i},
	] as const;

	for (const invalidCase of invalidCases) {
		await withFixtureRoot(async (skillRootDir) => {
			await writeSkillFixture(skillRootDir, "dependency");
			await writeSkillFixture(skillRootDir, "owner", {metadata: invalidCase.metadata});
			await assert.rejects(() => readResolvedSkillDocuments(buildSkillPaths("owner", skillRootDir)), invalidCase.expected);
		});
	}
});

test("metadata JSON root must be an object", async () => {
	for (const invalidMetadataSource of ["null\n", "[]\n"] as const) {
		await withFixtureRoot(async (skillRootDir) => {
			await writeSkillFixture(skillRootDir, "owner");
			await writeFile(buildSkillPaths("owner", skillRootDir).metadataPath, invalidMetadataSource, "utf8");
			await assert.rejects(() => readResolvedSkillDocuments(buildSkillPaths("owner", skillRootDir)), /metadata\.json.*object/i);
		});
	}
});

test("document resolver keeps a per-call document cache for diamond graphs", async () => {
	const parserSource = await readFile(path.join(packageDir, "src", "parser.ts"), "utf8");

	assert.match(parserSource, /documentCache/u);
	assert.match(parserSource, /resolvedDocumentCache/u);
});

test("progressive rules require a short, non-empty, one-line appliesWhen", async () => {
	const invalidConditions = [
		{appliesWhen: null, expected: /appliesWhen.*one-line.*160/i},

		{appliesWhen: "", expected: /appliesWhen.*no "- " items/i},
		{appliesWhen: `line one\nline two`, expected: /Invalid frontmatter line.*one line/i},
		{appliesWhen: "x".repeat(161), expected: /appliesWhen.*one-line.*160/i},
	] as const;

	for (const {appliesWhen, expected} of invalidConditions) {
		await withFixtureRoot(async (skillRootDir) => {
			await writeSkillFixture(skillRootDir, "owner", {rules: [{appliesWhen}]});
			await assert.rejects(() => validateSkill(buildSkillPaths("owner", skillRootDir)), expected);
		});
	}
});

test("progressive validation rejects normative prose placed after the first Incorrect example", async () => {
	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "owner", {rules: [{appliesWhen: "Editing owner code."}]});
		const ownerPaths = buildSkillPaths("owner", skillRootDir);
		const rulePath = path.join(ownerPaths.rulesDir, "fixture-rule-1.md");
		await writeFile(rulePath, `${await readFile(rulePath, "utf8")}Hidden normative requirement.\n`, "utf8");

		await assert.rejects(() => validateSkill(ownerPaths), /fixture-rule-1.*prose.*after.*Incorrect/i);
	});
});

test("reviewWith and requiresSelected resolve local and reachable companion rule IDs", async () => {
	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "dependency", {rules: [{fileName: "fixture-cross.md", appliesWhen: "Editing the dependency."}]});
		await writeSkillFixture(skillRootDir, "owner", {
			metadata: {companions: [{skill: "dependency", mode: "required"}]},
			rules: [
				{fileName: "fixture-local.md", appliesWhen: "Editing local code."},
				{
					fileName: "fixture-owner.md",
					appliesWhen: "Editing owner code.",
					requiresSelected: ["fixture-local"],
					reviewWith: ["dependency/fixture-cross"],
				},
			],
		});
		await writeFile(
			path.join(skillRootDir, "owner", "routing-evals.json"),
			`${JSON.stringify(
				{
					version: 1,
					skill: "owner",
					scenarios: [
						{
							id: "owner-review-targets",
							prompt: "Review every local and companion fixture rule.",
							files: ["src/owner.ts"],
							expectedSkills: ["owner", "dependency"],
							expectedSelected: {owner: ["fixture-local", "fixture-owner"], dependency: ["fixture-cross"]},
						},
					],
				},
				null,
				2,
			)}\n`,
			"utf8",
		);

		await validateSkill(buildSkillPaths("owner", skillRootDir));
	});
});

test("reviewWith rejects duplicate, unknown, and unreachable targets", async () => {
	const invalidCases = [
		{reviewWith: ["fixture-local", "fixture-local"], expected: /reviewWith.*duplicates/i},
		{reviewWith: ["fixture-owner"], expected: /routing targets.*reference.*itself/i},
		{reviewWith: ["missing-local"], expected: /unknown reviewWith target "missing-local"/i},
		{reviewWith: ["dependency/missing-cross"], expected: /unknown reviewWith target "dependency\/missing-cross"/i},
		{reviewWith: ["unreachable/fixture-cross"], expected: /unreachable reviewWith target "unreachable\/fixture-cross"/i},
	] as const;

	for (const invalidCase of invalidCases) {
		await withFixtureRoot(async (skillRootDir) => {
			await writeSkillFixture(skillRootDir, "dependency", {
				rules: [{fileName: "fixture-cross.md", appliesWhen: "Editing the dependency."}],
			});
			await writeSkillFixture(skillRootDir, "unreachable", {
				rules: [{fileName: "fixture-cross.md", appliesWhen: "Editing an unreachable skill."}],
			});
			await writeSkillFixture(skillRootDir, "owner", {
				metadata: {companions: [{skill: "dependency", mode: "required"}]},
				rules: [
					{fileName: "fixture-local.md", appliesWhen: "Editing local code."},
					{fileName: "fixture-owner.md", appliesWhen: "Editing owner code.", reviewWith: [...invalidCase.reviewWith]},
				],
			});
			await assert.rejects(() => validateSkill(buildSkillPaths("owner", skillRootDir)), invalidCase.expected);
		});
	}
});

test("requiresSelected rejects duplicate, unknown, and unreachable targets", async () => {
	const invalidCases = [
		{requiresSelected: ["fixture-local", "fixture-local"], expected: /requiresSelected.*duplicates/i},
		{requiresSelected: ["fixture-owner"], expected: /routing targets.*reference.*itself/i},
		{requiresSelected: ["missing-local"], expected: /unknown requiresSelected target "missing-local"/i},
		{requiresSelected: ["dependency/missing-cross"], expected: /unknown requiresSelected target "dependency\/missing-cross"/i},
		{requiresSelected: ["unreachable/fixture-cross"], expected: /unreachable requiresSelected target "unreachable\/fixture-cross"/i},
	] as const;

	for (const invalidCase of invalidCases) {
		await withFixtureRoot(async (skillRootDir) => {
			await writeSkillFixture(skillRootDir, "dependency", {
				rules: [{fileName: "fixture-cross.md", appliesWhen: "Editing the dependency."}],
			});
			await writeSkillFixture(skillRootDir, "unreachable", {
				rules: [{fileName: "fixture-cross.md", appliesWhen: "Editing an unreachable skill."}],
			});
			await writeSkillFixture(skillRootDir, "owner", {
				metadata: {companions: [{skill: "dependency", mode: "required"}]},
				rules: [
					{fileName: "fixture-local.md", appliesWhen: "Editing local code."},
					{fileName: "fixture-owner.md", appliesWhen: "Editing owner code.", requiresSelected: [...invalidCase.requiresSelected]},
				],
			});
			await assert.rejects(() => validateSkill(buildSkillPaths("owner", skillRootDir)), invalidCase.expected);
		});
	}
});

test("mandatory and conditional routing targets stay disjoint", async () => {
	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "owner", {
			rules: [
				{fileName: "fixture-local.md", appliesWhen: "Editing local code."},
				{
					fileName: "fixture-owner.md",
					appliesWhen: "Editing owner code.",
					requiresSelected: ["fixture-local"],
					reviewWith: ["fixture-local"],
				},
			],
		});

		await assert.rejects(
			() => validateSkill(buildSkillPaths("owner", skillRootDir)),
			/both requiresSelected and reviewWith.*fixture-local/i,
		);
	});
});

test("recursive validation rejects companion cycles", async () => {
	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "one", {metadata: {companions: [{skill: "two", mode: "required"}]}});
		await writeSkillFixture(skillRootDir, "two", {metadata: {companions: [{skill: "one", mode: "required"}]}});
		await assert.rejects(() => validateSkill(buildSkillPaths("one", skillRootDir)), /Circular skill companions.*one -> two -> one/i);
	});
});

test("diamond companion graphs validate and resolve each skill once", async () => {
	await withFixtureRoot(async (skillRootDir) => {
		await writeSkillFixture(skillRootDir, "leaf");
		await writeSkillFixture(skillRootDir, "left", {metadata: {companions: [{skill: "leaf", mode: "required"}]}});
		await writeSkillFixture(skillRootDir, "right", {metadata: {companions: [{skill: "leaf", mode: "required"}]}});
		await writeSkillFixture(skillRootDir, "owner", {
			metadata: {
				companions: [
					{skill: "left", mode: "required"},
					{skill: "right", mode: "required"},
				],
			},
		});

		await writeFile(
			path.join(skillRootDir, "owner", "routing-evals.json"),
			`${JSON.stringify({
				version: 1,
				skill: "owner",
				scenarios: [
					{
						id: "owner-diamond",
						prompt: "Change the owner fixture.",
						files: ["src/fixture.ts"],
						expectedSkills: ["owner", "left", "right", "leaf"],
						expectedSelected: {owner: ["fixture-rule-1"], left: [], right: [], leaf: []},
					},
				],
			})}\n`,
			"utf8",
		);

		await validateSkill(buildSkillPaths("owner", skillRootDir));
		const resolved = await readResolvedSkillDocuments(buildSkillPaths("owner", skillRootDir));
		assert.deepEqual(
			resolved.map((document) => document.skillName),
			["leaf", "left", "right", "owner"],
		);
		assert.deepEqual(
			resolved.at(-1)?.metadata.companions?.map((companion) => companion.skill),
			["left", "right"],
		);
	});
});

test("contracts accept a mermaid diagram in the normative prose and numbered example markers", () => {
	const rule = createRoutingDocument().rules[0];
	rule.body = [
		"## Observe State",
		"",
		"**Impact: MEDIUM (State impact.)**",
		"",
		"Pick the tool by its source of truth.",
		"",
		"```mermaid",
		"flowchart TD",
		"\ta[server] --> b[query]",
		"```",
		"",
		"**Incorrect 1 (local copy):**",
		"",
		"```ts",
		"const bad = true;",
		"```",
		"",
		"**Correct 1 (query):**",
		"",
		"```ts",
		"const good = true;",
		"```",
	].join("\n");
	rule.impact = "MEDIUM";

	const contract = generateRuleContractMarkdown(rule);

	assert.match(contract, /```mermaid\nflowchart TD/);
	assert.match(contract, /\*\*Incorrect 1 \(local copy\):\*\*/);
	assert.match(contract, /\*\*Correct 1 \(query\):\*\*/);

	const codeInProse = createRoutingDocument().rules[0];
	codeInProse.body = rule.body.replace("```mermaid\nflowchart TD\n\ta[server] --> b[query]", "```ts\nconst hidden = 1;");
	assert.throws(() => generateRuleContractMarkdown(codeInProse), /fenced example before the Incorrect boundary/);
});

test("rule discipline requires numbered example pairs to match one Incorrect with one Correct of the same shape", () => {
	const pairBody = (correctMarker: string, correctLang = "ts"): string =>
		[
			"## Observe State",
			"",
			"**Impact: MEDIUM (State impact.)**",
			"",
			"Pick the tool by its source of truth.",
			"",
			"**Incorrect 1 (local copy):**",
			"",
			"```ts",
			"const bad = true;",
			"```",
			"",
			`**${correctMarker}:**`,
			"",
			`\`\`\`${correctLang}`,
			"const good = true;",
			"```",
		].join("\n");
	const disciplineMessage = (body: string): string => {
		const document = createRoutingDocument();
		(document.rules[0] as {body: string}).body = body;

		try {
			assertRuleDiscipline(document);
			return "";
		} catch (error) {
			return error instanceof Error ? error.message : String(error);
		}
	};

	assert.doesNotMatch(disciplineMessage(pairBody("Correct 1 (query)")), /짝 번호 1/);
	assert.match(disciplineMessage(pairBody("Correct (query)")), /짝 번호 1는 Incorrect 와 Correct 가 하나씩 있어야 한다/);
	assert.match(disciplineMessage(pairBody("Correct 1 (query)", "tsx")), /짝 번호 1의 1번째 블록 언어가 다르다\(ts:tsx\)/);
});

test("rule discipline refuses each verb that the naming rule forbids, and allows make only in a fixture or a mock", async () => {
	const namingRule = await readFile(
		path.join(packageDir, "skill/typescript/rules/03-09-functions-name-functions-by-what-comes-out.md"),
		"utf8",
	);
	const forbiddenRows = namingRule.split("| 쓰지 않는 동사 | 대신 쓰는 동사 |\n| --- | --- |\n")[1].split("\n\n")[0].split("\n");
	const forbiddenVerbs = forbiddenRows.flatMap((row) => [...row.split("|")[1].matchAll(/`([a-z]+)`/g)].map((match) => match[1]));
	const verbMessage = (filePath: string, name: string): string => {
		const document = createRoutingDocument();
		(document.rules[0] as {body: string}).body = [
			"## Observe State",
			"",
			"**Impact: MEDIUM (State impact.)**",
			"",
			"**Incorrect 1 (사본을 둡니다):**",
			"",
			"```ts",
			"const bad = true;",
			"```",
			"",
			"**Correct 1 (쿼리를 읽습니다):**",
			"",
			"```ts",
			`// ${filePath}`,
			`export const ${name} = () => rows;`,
			"```",
		].join("\n");

		try {
			assertRuleDiscipline(document);
			return "";
		} catch (error) {
			return error instanceof Error ? error.message : String(error);
		}
	};

	assert.equal(forbiddenVerbs.length, 21);

	for (const verb of forbiddenVerbs) {
		assert.match(verbMessage("src/order/orders.ts", `${verb}Orders`), new RegExp(`"${verb}"는 첫 동사로 쓰지 않는다`));
	}

	assert.doesNotMatch(verbMessage("test/_fixture/make-orders.ts", "makeOrders"), /첫 동사/);
	assert.doesNotMatch(verbMessage("src/service/mock/make-orders.ts", "makeOrders"), /첫 동사/);
	assert.match(verbMessage("test/_fixture/map-orders.ts", "mapOrders"), /첫 동사/);
	assert.doesNotMatch(verbMessage("src/order/orders.ts", "calculateOrders"), /첫 동사/);
});

test("rule discipline blocks the countable sentence faults of CONTRIBUTING 3.5 outside code", () => {
	const proseMessage = (prose: string, label = "사본을 둡니다", impactDescription = "State impact."): string => {
		const document = createRoutingDocument();
		(document.rules[0] as {impactDescription: string}).impactDescription = impactDescription;
		(document.rules[0] as {body: string}).body = [
			"## Observe State",
			"",
			`**Impact: MEDIUM (${impactDescription})**`,
			"",
			prose,
			"",
			`**Incorrect 1 (${label}):**`,
			"",
			"```ts",
			"const bad = true;",
			"```",
			"",
			"**Correct 1 (쿼리를 읽습니다):**",
			"",
			"```ts",
			"const good = true;",
			"```",
		].join("\n");

		try {
			assertRuleDiscipline(document);
			return "";
		} catch (error) {
			return error instanceof Error ? error.message : String(error);
		}
	};

	assert.match(proseMessage("상태·결과를 함께 씁니다."), /가운뎃점은 쓰지 않는다/);
	assert.match(proseMessage("값이 화면에 보여집니다."), /이중 피동은 쓰지 않는다/);
	assert.match(proseMessage("상태 및 결과를 씁니다."), /"및" 대신/);
	assert.match(proseMessage("`a` 및 `b`를 씁니다."), /"및" 대신/);
	assert.match(proseMessage("값 — 이유를 씁니다."), /줄표는 쓰지 않는다/);
	assert.match(proseMessage("본문은 맞습니다.", "상태·결과를 둡니다"), /가운뎃점은 쓰지 않는다/);
	assert.match(proseMessage("본문은 맞습니다.", "사본을 둡니다", "상태가 보여집니다."), /이중 피동은 쓰지 않는다/);
	assert.match(proseMessage("기준은 이 표로 함."), /개조식 끝맺음/);
	assert.match(proseMessage("값을 고르는 기준입니다."), /"선택하다"를 쓴다/);
	assert.match(proseMessage("값 하나를 고릅니다."), /"선택하다"를 쓴다/);
	assert.match(proseMessage("기준을 문서에 적음."), /개조식 끝맺음/);
	assert.match(proseMessage("규약이 두 곳에서 다르게 늙습니다."), /생물의 동작/);
	assert.match(proseMessage("질의가 사는 문서를 가리킵니다."), /생물의 동작/);
	assert.doesNotMatch(proseMessage("검사는 값이 모자라는 경우를 막습니다."), /생물의 동작/);
	assert.doesNotMatch(proseMessage("`a·b`와 `고르기` 이름은 코드 글자라 그대로 둡니다."), /쓰지 않는다|대신|끝맺음/);
	assert.doesNotMatch(
		proseMessage("간격을 고르게 맞추는 표는 다음.\n\n| 칸 | 값 |\n| --- | --- |\n| — | 없음 |"),
		/쓰지 않는다|대신|끝맺음/,
	);
});

test("validate CLI validates the target skill once", () => {
	const cliResult = spawnSync(process.execPath, [tsxCliPath, validateModulePath, "--skill=typescript"], {
		cwd: packageDir,
		encoding: "utf8",
	});

	assert.equal(cliResult.status, 0, cliResult.stderr);
	assert.equal((cliResult.stdout.match(/Validated typescript:/g) ?? []).length, 1, cliResult.stdout);
});
