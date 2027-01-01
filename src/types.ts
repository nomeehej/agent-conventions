// -----------------------------------------------------------------------------------------------------------------------------------------
// 저장소의 절대 경로
//
// currentDir  `src/config.ts`가 있는 폴더입니다.
// packageDir  `package.json`이 있는 폴더입니다.
// repoDir     저장소의 루트입니다. packageDir과 같습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface PackagePaths {
	currentDir: string;
	packageDir: string;
	repoDir: string;
	skillRootDir: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 명령 인자의 해석 결과
//
// skill         대상으로 지정한 스킬의 이름입니다. 모든 스킬이 대상인 경우, 없습니다.
// skillRootDir  테스트용 스킬이나 다른 체크아웃을 대상으로 하는 경우에 지정하는 절대 경로입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface CliArgs {
	all: boolean;
	skill?: string;
	skillRootDir?: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬 하나의 절대 경로
//
// metadataPath         `metadata.json`의 경로입니다.
// skillEntrypointPath  `SKILL.md`의 경로입니다.
// sectionsPath         `rules/_sections.md`의 경로입니다.
// rulesIndexPath       빌드가 생성하는 `RULES_INDEX.md`의 경로입니다.
// ruleContractsDir     빌드가 생성하는 `contracts/`의 경로입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface SkillPaths {
	skillName: string;
	skillDir: string;
	rulesDir: string;
	metadataPath: string;
	skillEntrypointPath: string;
	sectionsPath: string;
	rulesIndexPath: string;
	ruleContractsDir: string;
	routingEvalsPath: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// companion의 활성화 방식
//
// @desc  `required`는 항상 활성화되며, `conditional`은 `appliesWhen`의 조건에 맞는 경우에만 활성화됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export type CompanionMode = "required" | "conditional";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함께 활성화되는 스킬
//
// appliesWhen  활성화 조건입니다. mode가 `conditional`인 경우에만 있습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface SkillCompanion {
	skill: string;
	mode: CompanionMode;
	appliesWhen?: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// `metadata.json`의 내용
//
// abstract    스킬의 개요 본문입니다.
// lead        스킬의 개요를 여는 명사구입니다.
// references  참고 자료의 주소입니다.
// layered     두 층 스킬인 경우 참입니다. `metadata.json` 없이 `SKILL.md`의 표시로 정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface SkillMetadata {
	title: string;
	version: string;
	organization: string;
	date?: string;
	abstract: string;
	lead?: string;
	references?: string[];
	companions?: SkillCompanion[];
	layered?: boolean;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬 하나의 문서
//
// sections  섹션 번호의 순서로 정렬됩니다.
// rules     파일명의 순서로 정렬됩니다. companion의 규칙은 포함되지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface LoadedSkillDocument {
	skillName: string;
	metadata: SkillMetadata;
	sections: SkillSection[];
	rules: SkillRule[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// `rules/_sections.md`의 섹션 하나
//
// order   섹션의 번호입니다. 규칙 파일명의 첫 번호와 같아야 합니다.
// lead    섹션의 주제를 적은 명사구입니다. 원본에 없는 경우, 빈 문자열입니다.
// prefix  규칙의 stable ID에서 첫 부분과 같습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface SkillSection {
	order: number;
	title: string;
	titleKo: string;
	lead: string;
	prefix: string;
	impact: string;
	description: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 파일 하나
//
// prefix                stable ID의 첫 부분입니다. prefix가 같은 섹션에 배정됩니다.
// impactDescription     본문의 Impact 줄과 같아야 합니다.
// appliesWhen           적용 조건 한 줄입니다. 불릿으로 적은 경우, 불릿을 모두 이은 문장입니다.
// appliesWhenBullets    불릿으로 적은 적용 조건의 원문입니다. 한 줄로 적은 경우, 빈 목록입니다.
// requiresSelected      이 규칙이 선택된 경우, 함께 선택되는 규칙의 ID입니다.
// requiredOnCompletion  참인 경우, 마무리 확인에 항상 포함됩니다.
// reviewWith            함께 선택하지 않고 다시 검토만 하는 규칙의 ID입니다.
// body                  `<<<` 줄을 예제의 코드로 바꾼 본문입니다.
// source                `<<<` 줄이 남아 있는 원문입니다.
// layer                 에이전트가 규칙을 읽는 방법입니다. `check`, `brief`, `full` 가운데 하나입니다.
// checkedBy             규칙을 지금 확인하는 도구입니다.
// readWhen              `full` 층의 규칙에서 원문을 읽을 조건입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface SkillRule {
	fileName: string;
	prefix: string;
	title: string;
	titleKo: string;
	impact: string;
	impactDescription?: string;
	tags: string[];
	appliesWhen?: string;
	appliesWhenBullets?: string[];
	requiresSelected: string[];
	requiredOnCompletion: boolean;
	reviewWith: string[];
	body: string;
	source: string;
	layer?: string;
	checkedBy?: string;
	readWhen?: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 라우팅의 기대값
//
// expectedSkills    활성화되어야 하는 스킬의 이름입니다.
// expectedSelected  스킬의 이름별로 선택되어야 하는 규칙의 stable ID입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface RoutingExpectedPartition {
	expectedSkills: string[];
	expectedSelected: Record<string, string[]>;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 변경 범위가 넓어진 후의 기대값
//
// evidence  범위가 넓어졌음을 확인할 수 있는 변경입니다.
// files     처음의 파일까지 모두 포함한 목록입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface RoutingScopeDrift extends RoutingExpectedPartition {
	evidence: string;
	files: string[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 라우팅 시나리오 하나
//
// id          모든 스킬의 매니페스트에서 고유해야 합니다.
// files       규칙을 처음 선택하는 시점의 변경 파일입니다.
// scopeDrift  작업 중에 변경 범위가 넓어지는 시나리오에만 있습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface RoutingEvalScenario extends RoutingExpectedPartition {
	id: string;
	prompt: string;
	files: string[];
	scopeDrift?: RoutingScopeDrift;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// `routing-evals.json`의 내용
//
// version  매니페스트의 형식 번호입니다.
// skill    매니페스트가 있는 스킬의 이름입니다. 시나리오마다 처음의 범위나 바뀐 범위에서 활성화되어야 합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface RoutingEvalManifest {
	version: 1;
	skill: string;
	scenarios: RoutingEvalScenario[];
}
