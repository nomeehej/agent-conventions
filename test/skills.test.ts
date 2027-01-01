import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {access, mkdir, mkdtemp, readFile, rename, rm, symlink, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import test from "node:test";
import {fileURLToPath} from "node:url";

import {buildSkill} from "../src/build.js";
import {checkGeneratedSkill} from "../src/check-generated.js";
import {buildSkillPaths, isBuildableSkill, listSkillNames} from "../src/config.js";
import {parseFrontmatter, readResolvedSkillDocuments} from "../src/parser.js";
import {validateSkill} from "../src/validate.js";

const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트용 스킬의 값
//
// companions  `## 함께 여는 스킬`에 적을 스킬의 이름입니다.
// ruleNames   규칙 파일명에서 `.md`를 뺀 이름입니다.
// gist        모든 규칙에 적을 요지입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface SkillFixture {
	companions?: string[];
	ruleNames?: string[];
	gist?: string;
}

const toRuleSource = (gist: string): string =>
	`---\nlayer: brief\n---\n\n# 표본\n\n${gist}\n\n**Correct (바른 예입니다):**\n\n\`\`\`ts\nconst value = 1;\n\`\`\`\n`;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트용 스킬의 생성
//
// @desc  전달된 값과 기본값으로 `SKILL.md`와 규칙 파일을 스킬 루트에 저장합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const writeSkill = async (skillRootDir: string, skillName: string, fixture: SkillFixture = {}): Promise<void> => {
	const skillDir = path.join(skillRootDir, skillName);
	const companions = (fixture.companions ?? []).map((companion) => `\`convention-${companion}\`를 켭니다.`);

	await mkdir(path.join(skillDir, "rules"), {recursive: true});
	await writeFile(
		path.join(skillDir, "SKILL.md"),
		[`# ${skillName}`, "", "## 함께 여는 스킬", "", ...companions, "", "<!-- rules:start -->", "<!-- rules:end -->", ""].join("\n"),
	);

	for (const ruleName of fixture.ruleNames ?? ["01-01-fixture-rule"]) {
		await writeFile(path.join(skillDir, "rules", `${ruleName}.md`), toRuleSource(fixture.gist ?? "요지입니다."));
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬 루트의 준비
//
// @desc  임시 스킬 루트를 만들어 run에 전달하며, 실행이 끝난 후 폴더를 삭제합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const withSkillRoot = async (run: (skillRootDir: string) => Promise<void>): Promise<void> => {
	const skillRootDir = await mkdtemp(path.join(tmpdir(), "agent-conventions-skills-"));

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

test("the build fills the rule list, and the check reports a stale list without writing it", async () => {
	await withSkillRoot(async (skillRootDir) => {
		await writeSkill(skillRootDir, "leaf");
		await writeSkill(skillRootDir, "owner", {companions: ["leaf"]});
		const leaf = buildSkillPaths("leaf", skillRootDir);
		const owner = buildSkillPaths("owner", skillRootDir);

		await assert.rejects(() => checkGeneratedSkill(owner), /stale generated rule list/);
		await buildSkill(leaf);
		await buildSkill(owner);
		await checkGeneratedSkill(owner);

		const built = await readFile(owner.skillEntrypointPath, "utf8");
		assert.match(built, /\*\*1\.1\*\* 요지입니다\./);
		await buildSkill(owner);
		assert.equal(await readFile(owner.skillEntrypointPath, "utf8"), built);

		await writeFile(path.join(leaf.rulesDir, "01-01-fixture-rule.md"), toRuleSource("바뀐 요지입니다."));
		const leafList = await readFile(leaf.skillEntrypointPath, "utf8");
		await assert.rejects(() => checkGeneratedSkill(owner), /leaf: stale generated rule list/);
		assert.equal(await readFile(leaf.skillEntrypointPath, "utf8"), leafList);
	});
});

test("the build writes nothing when a companion cannot be read", async () => {
	await withSkillRoot(async (skillRootDir) => {
		await writeSkill(skillRootDir, "owner", {companions: ["typescript"]});
		const owner = buildSkillPaths("owner", skillRootDir);
		const before = await readFile(owner.skillEntrypointPath, "utf8");

		await assert.rejects(() => buildSkill(owner), /Companion skill "typescript" referenced by "owner" is not buildable/);
		await assert.rejects(() => validateSkill(owner), /Companion skill "typescript" referenced by "owner" is not buildable/);
		assert.equal(await readFile(owner.skillEntrypointPath, "utf8"), before);
	});
});

test("a skill needs a readable SKILL.md with the rule list markers, also as a companion", async () => {
	await withSkillRoot(async (skillRootDir) => {
		await writeSkill(skillRootDir, "dependency");
		await writeSkill(skillRootDir, "owner", {companions: ["dependency"]});
		const dependency = buildSkillPaths("dependency", skillRootDir);
		const owner = buildSkillPaths("owner", skillRootDir);

		await writeFile(dependency.skillEntrypointPath, "# dependency\n");
		await assert.rejects(() => validateSkill(owner), /dependency: SKILL\.md needs the rule list markers/);

		await rm(dependency.skillEntrypointPath);
		assert.equal(await isBuildableSkill("dependency", skillRootDir), true);
		await assert.rejects(() => validateSkill(owner), /dependency: skill is missing readable SKILL\.md/);
	});
});

test("the build and the check refuse a SKILL.md that is a symlink", async (context) => {
	await withSkillRoot(async (skillRootDir) => {
		await writeSkill(skillRootDir, "owner");
		const owner = buildSkillPaths("owner", skillRootDir);
		const relocated = path.join(skillRootDir, "relocated.md");
		const before = await readFile(owner.skillEntrypointPath, "utf8");
		await rename(owner.skillEntrypointPath, relocated);
		if (!(await createSymlinkOrSkip({context, targetPath: relocated, linkPath: owner.skillEntrypointPath, type: "file"}))) return;

		await assert.rejects(() => buildSkill(owner), /regular file.*symlink/);
		await assert.rejects(() => checkGeneratedSkill(owner), /regular file.*symlink/);
		assert.equal(await readFile(relocated, "utf8"), before);
	});
});

test("a skill directory symlink cannot leave the skill root or receive writes", async (context) => {
	await withSkillRoot(async (skillRootDir) => {
		await withSkillRoot(async (outsideRootDir) => {
			await writeSkill(outsideRootDir, "owner");
			const outsideSkillDir = path.join(outsideRootDir, "owner");
			const before = await readFile(path.join(outsideSkillDir, "SKILL.md"), "utf8");
			const linkPath = path.join(skillRootDir, "owner");
			if (!(await createSymlinkOrSkip({context, targetPath: outsideSkillDir, linkPath, type: "dir"}))) return;

			const escaped = buildSkillPaths("owner", skillRootDir);

			assert.equal(await isBuildableSkill("owner", skillRootDir), false);
			await assert.rejects(() => buildSkill(escaped), /skill.*real directory.*symlink/i);
			await assert.rejects(() => checkGeneratedSkill(escaped), /skill.*real directory.*symlink/i);
			await assert.rejects(() => validateSkill(escaped), /skill.*real directory.*symlink/i);
			assert.equal(await readFile(path.join(outsideSkillDir, "SKILL.md"), "utf8"), before);
			await access(outsideSkillDir);
		});
	});
});

test("a skill root symlink fails discovery instead of an empty run over all skills", async (context) => {
	await withSkillRoot(async (realRootDir) => {
		await withSkillRoot(async (linkParentDir) => {
			await writeSkill(realRootDir, "owner");
			const linkPath = path.join(linkParentDir, "linked-skills");
			if (!(await createSymlinkOrSkip({context, targetPath: realRootDir, linkPath, type: "dir"}))) return;

			await assert.rejects(() => listSkillNames(linkPath), /skill root.*real directory.*symlink/i);
		});
	});
});

test("skill discovery stays inside the given root, and a name with a path is refused", async () => {
	await withSkillRoot(async (skillRootDir) => {
		await writeSkill(skillRootDir, "zeta");
		await writeSkill(skillRootDir, "alpha");
		await mkdir(path.join(skillRootDir, "kit"));

		assert.deepEqual(await listSkillNames(skillRootDir), ["alpha", "kit", "zeta"]);
		assert.equal(await isBuildableSkill("alpha", skillRootDir), true);
		assert.equal(await isBuildableSkill("kit", skillRootDir), false);
		assert.equal(await isBuildableSkill("react", skillRootDir), false);
		assert.equal(buildSkillPaths("react_v2.preview@team", skillRootDir).skillDir, path.join(skillRootDir, "react_v2.preview@team"));

		for (const name of ["", " react", "react ", ".", "..", "../outside", "nested/react", "nested\\react", path.resolve("outside")]) {
			assert.throws(() => buildSkillPaths(name, skillRootDir), /invalid skill name/i, name);
		}
	});
});

test("companions that form a cycle are rejected", async () => {
	await withSkillRoot(async (skillRootDir) => {
		await writeSkill(skillRootDir, "one", {companions: ["two"]});
		await writeSkill(skillRootDir, "two", {companions: ["one"]});

		await assert.rejects(() => validateSkill(buildSkillPaths("one", skillRootDir)), /Circular skill companions.*one -> two -> one/i);
	});
});

test("a diamond of companions validates and resolves each skill once", async () => {
	await withSkillRoot(async (skillRootDir) => {
		await writeSkill(skillRootDir, "leaf");
		await writeSkill(skillRootDir, "left", {companions: ["leaf"]});
		await writeSkill(skillRootDir, "right", {companions: ["leaf"]});
		await writeSkill(skillRootDir, "owner", {companions: ["left", "right"]});
		const owner = buildSkillPaths("owner", skillRootDir);

		await validateSkill(owner);
		const resolved = await readResolvedSkillDocuments(owner);

		assert.deepEqual(
			resolved.map((document) => document.skillName),
			["leaf", "left", "right", "owner"],
		);
		assert.deepEqual(resolved.at(-1)?.companions, ["left", "right"]);
	});
});

test("the rule numbers of a section run from 1 without a gap in one section number", async () => {
	const cases: [string[], RegExp][] = [
		[["01-01-fixture-a", "01-03-fixture-b"], /run 1\.\.2; found 1, 3/],
		[["01-01-fixture-a", "02-02-fixture-b"], /more than one filename section number/],
		[["fixture-a"], /filename must be "NN-MM-"/],
		[["01-01-규칙 이름"], /filename must be "NN-MM-"/],
		[["01-01-alpha-a", "01-01-beta-a"], /repeats the rule number or ID "1\.1"/],
		[["01-01-fixture-a", "01-02-fixture-a"], /repeats the rule number or ID "fixture-a"/],
	];

	for (const [ruleNames, message] of cases) {
		await withSkillRoot(async (skillRootDir) => {
			await writeSkill(skillRootDir, "owner", {ruleNames});

			await assert.rejects(() => validateSkill(buildSkillPaths("owner", skillRootDir)), message);
		});
	}
});

test("a skill needs rule files and a name that a companion can name", async () => {
	await withSkillRoot(async (skillRootDir) => {
		await writeSkill(skillRootDir, "owner", {ruleNames: []});
		await writeSkill(skillRootDir, "타입 규칙");
		const owner = buildSkillPaths("owner", skillRootDir);

		await assert.rejects(() => buildSkill(owner), /owner: skill has no rule files/);
		await assert.rejects(() => validateSkill(owner), /owner: skill has no rule files/);
		await assert.rejects(() => validateSkill(buildSkillPaths("타입 규칙", skillRootDir)), /skill name must use lowercase/);

		await rm(owner.rulesDir, {recursive: true});
		await assert.rejects(() => validateSkill(owner), /owner: skill is missing readable rules/);
	});
});

test("rule frontmatter takes the three layer keys once each on one line", () => {
	const source = "---\nlayer: full\nreadWhen: '표를: 볼 때'\ncheckedBy: owners'\n\n---\n# 표본";

	assert.deepEqual(parseFrontmatter(source).frontmatter, {layer: "full", readWhen: "표를: 볼 때", checkedBy: "owners'"});
	assert.throws(() => parseFrontmatter('---\nreadWhen: "unclosed\n---\n'), /Unmatched quoted scalar.*readWhen/);
	assert.throws(() => parseFrontmatter("---\nreadWhen: \"mismatch'\n---\n"), /Unmatched quoted scalar.*readWhen/);
	assert.throws(() => parseFrontmatter("---\nreadWhen: A\n continued\n---\n"), /Invalid frontmatter line/);
	assert.throws(() => parseFrontmatter("---\nreadWhen: >\n---\n"), /"readWhen" must stay on one line/);
	assert.throws(() => parseFrontmatter("---\n layer: full\n---\n"), /Invalid frontmatter line/);
	assert.throws(() => parseFrontmatter("---\nlayer: full\nlayer: brief\n---\n"), /Duplicate frontmatter key/);
	assert.throws(() => parseFrontmatter("---\nlayer: full\n# 표본"), /frontmatter block/);

	for (const key of ["title", "impact", "appliesWhen", "tags", "requiresSelected", "reviewWith", "requiredOnCompletion"]) {
		assert.throws(() => parseFrontmatter(`---\n${key}: value\n---\n`), /Unknown frontmatter key/, key);
	}
});

test("the validate command validates the target skill once", () => {
	const tsxCliPath = path.join(packageDir, "node_modules", "tsx", "dist", "cli.mjs");
	const result = spawnSync(process.execPath, [tsxCliPath, path.join(packageDir, "script", "validate.ts"), "--skill=typescript"], {
		cwd: packageDir,
		encoding: "utf8",
	});

	assert.equal(result.status, 0, result.stderr);
	assert.equal((result.stdout.match(/Validated typescript:/g) ?? []).length, 1, result.stdout);
});
