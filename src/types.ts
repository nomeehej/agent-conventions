export interface PackagePaths {
	currentDir: string;
	packageDir: string;
	repoDir: string;
	skillRootDir: string;
}

// skillRootDir는 fixture나 다른 체크아웃을 볼 때 건네는 절대 경로입니다.
export interface CliArgs {
	all: boolean;
	skill?: string;
	skillRootDir?: string;
}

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

export type CompanionMode = "required" | "conditional";

// required는 항상 켜고 conditional은 appliesWhen이 맞을 때만 켭니다.
export interface SkillCompanion {
	skill: string;
	mode: CompanionMode;
	appliesWhen?: string;
}

// lead는 사이트에서 skill 첫 문단이 되는 명사구 한 줄입니다.
export interface SkillMetadata {
	title: string;
	version: string;
	organization: string;
	date?: string;
	abstract: string;
	lead?: string;
	references?: string[];
	companions?: SkillCompanion[];
}

export interface LoadedSkillDocument {
	skillName: string;
	metadata: SkillMetadata;
	sections: SkillSection[];
	rules: SkillRule[];
}

// ----------------------------------------------------------------------------------------
// `rules/_sections.md`의 섹션 하나
//
// lead    사이트 섹션 페이지의 첫 문단입니다. 적지 않았으면 빈 문자열입니다.
// prefix  규칙 stable ID의 첫 토큰과 같습니다.
// ----------------------------------------------------------------------------------------
export interface SkillSection {
	order: number;
	title: string;
	titleKo: string;
	lead: string;
	prefix: string;
	impact: string;
	description: string;
}

// ----------------------------------------------------------------------------------------
// 규칙 파일 하나
//
// prefix                stable ID의 첫 토큰입니다. 섹션의 prefix와 맞춰 규칙을 배정합니다.
// impactDescription     본문의 Impact 줄과 같아야 합니다.
// appliesWhen           조건 한 줄입니다. 불렛으로 적었으면 모두 이은 문장입니다.
// appliesWhenBullets    사람용 화면에 보이는 불렛 원문입니다.
// requiresSelected      이 규칙이 선택되면 함께 선택할 규칙의 stable ID입니다.
// requiredOnCompletion  마무리 확인에 항상 넣을 규칙인지입니다.
// reviewWith            함께 선택하지 않고 다시 검토만 할 규칙의 stable ID입니다.
// body                  `<<<` 줄을 예제 코드로 바꾼 본문입니다.
// source                `<<<` 줄이 남은 원문입니다. 사이트가 읽습니다.
// ----------------------------------------------------------------------------------------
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
}

// expectedSelected의 키는 skill 이름이고 값은 규칙의 stable ID입니다.
export interface RoutingExpectedPartition {
	expectedSkills: string[];
	expectedSelected: Record<string, string[]>;
}

// ----------------------------------------------------------------------------------------
// 작업 중에 범위가 넓어진 뒤의 기대값
//
// evidence  범위가 넓어진 것을 보여 주는 변경입니다.
// files     처음 파일까지 모두 담은 마지막 목록입니다.
// ----------------------------------------------------------------------------------------
export interface RoutingScopeDrift extends RoutingExpectedPartition {
	evidence: string;
	files: string[];
}

// ----------------------------------------------------------------------------------------
// 라우팅 시나리오 하나
//
// id          모든 매니페스트에서 유일해야 합니다.
// files       처음 규칙을 고를 때의 변경 파일입니다.
// scopeDrift  작업 중에 범위가 넓어지는 시나리오에만 있습니다.
// ----------------------------------------------------------------------------------------
export interface RoutingEvalScenario extends RoutingExpectedPartition {
	id: string;
	prompt: string;
	files: string[];
	scopeDrift?: RoutingScopeDrift;
}

export interface RoutingEvalManifest {
	version: 1;
	skill: string;
	scenarios: RoutingEvalScenario[];
}
