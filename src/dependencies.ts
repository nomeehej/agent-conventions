import path from "node:path";

import type {SkillCompanion} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// companion 선언의 해석 결과
//
// skillNames  companions에서 스킬의 이름만 모은 목록입니다.
// companions  `metadata.json`에 선언한 순서를 유지합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface DependencyDeclaration {
	skillNames: string[];
	companions: SkillCompanion[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 라우팅 값의 형식
//
// maximumConditionLength  companion과 규칙의 `appliesWhen`에 허용하는 최대 글자 수입니다.
// safeStableNamePattern   Markdown의 코드 스팬과 경로에 그대로 사용할 수 있는 이름입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const maximumConditionLength = 160;
const safeStableNamePattern = /^[A-Za-z0-9][A-Za-z0-9._@-]*$/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙의 stable ID 변환
//
// @desc     규칙의 파일명에서 번호와 확장자를 제외한 이름을 반환합니다.
// @example  ("03-02-name-things.md") → "name-things"
// @example  ("name-things.md") → "name-things"
// -----------------------------------------------------------------------------------------------------------------------------------------
export const toRuleStableId = (fileName: string): string => fileName.replace(/\.md$/, "").replace(/^\d+-\d+-/, "");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 메타데이터의 형식 확인
//
// @desc  `metadata.json`의 최상위 값이 객체인지 확인하여 반환하며, 객체가 아닌 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const assertMetadataObject = (value: unknown, skillName: string): Record<string, unknown> => {
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		throw new Error(`${skillName}: metadata.json root must be an object.`);
	}

	return value as Record<string, unknown>;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬 이름의 확인
//
// @desc  스킬 루트의 바로 아래 폴더를 가리키는 이름인지 확인하여 반환하며, 그렇지 않은 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const assertValidSkillName = (value: unknown, owner: string = "Skill"): string => {
	const valid =
		typeof value === "string" &&
		value.length > 0 &&
		value === value.trim() &&
		value !== "." &&
		value !== ".." &&
		!value.includes("/") &&
		!value.includes("\\") &&
		!path.isAbsolute(value) &&
		!path.win32.isAbsolute(value);
	if (!valid) {
		throw new Error(
			`${owner}: invalid skill name "${String(value)}". Skill names must be non-empty, trimmed immediate-child names without path separators.`,
		);
	}

	return value as string;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 라우팅 식별자의 확인
//
// @desc  stable ID, 태그, 섹션의 prefix로 사용할 수 있는 글자인지 확인하여 반환하며, 그렇지 않은 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const assertValidRoutingIdentifier = (value: unknown, owner: string): string => {
	if (typeof value !== "string" || !safeStableNamePattern.test(value)) {
		throw new Error(
			`${owner}: invalid routing identifier "${String(value)}". Stable identifiers must start with an alphanumeric character and use only letters, numbers, dot, underscore, at-sign, or hyphen.`,
		);
	}

	return value;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 참조의 형식 확인
//
// @desc     `규칙 ID`나 `스킬/규칙 ID`의 형식인지 확인하여 반환하며, 그렇지 않은 경우 오류를 발생시킵니다.
// @caution  참조한 규칙이 있는지는 `validate.ts`에서 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const assertValidRuleTarget = (value: unknown, owner: string, fieldName: "requiresSelected" | "reviewWith"): string => {
	if (typeof value !== "string") throw new Error(`${owner}: invalid ${fieldName} routing identifier "${String(value)}".`);

	const segments = value.split("/");
	if (segments.length < 1 || segments.length > 2) throw new Error(`${owner}: invalid ${fieldName} routing identifier "${value}".`);

	for (const segment of segments) {
		assertValidRoutingIdentifier(segment, owner);
	}

	return value;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 적용 조건의 확인
//
// @desc  최대 글자 수를 넘지 않는 한 줄의 글인지 확인하여 반환하며, 그렇지 않은 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const assertRoutingCondition = (value: unknown, owner: string): string => {
	if (typeof value !== "string" || value.trim().length === 0 || /[\r\n]/.test(value) || value.length > maximumConditionLength) {
		throw new Error(`${owner} must be a non-empty one-line string of at most ${maximumConditionLength} characters.`);
	}

	return value;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// companion 목록의 해석
//
// @desc  companion마다 이름, mode, 조건을 확인하여 반환하며, 형식이 맞지 않거나 이름이 중복된 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const parseCompanions = (skillName: string, rawCompanions: unknown): SkillCompanion[] => {
	if (!Array.isArray(rawCompanions)) {
		throw new Error(`${skillName}: metadata.json field "companions" must be an array of companion objects.`);
	}

	const companions = rawCompanions.map((rawCompanion, index) => {
		if (typeof rawCompanion !== "object" || rawCompanion === null || Array.isArray(rawCompanion)) {
			throw new Error(`${skillName}: companion at index ${index} must be an object.`);
		}

		const {appliesWhen, mode, skill} = rawCompanion as Record<string, unknown>;
		if (typeof skill !== "string" || skill.trim().length === 0) {
			throw new Error(`${skillName}: companion at index ${index} must have a non-empty skill name (invalid skill name).`);
		}

		const companionSkill = assertValidSkillName(skill, `${skillName}: companion at index ${index}`);

		if (mode !== "required" && mode !== "conditional") {
			throw new Error(`${skillName}: companion "${companionSkill}" mode must be "required" or "conditional".`);
		}

		let normalizedAppliesWhen: string | undefined;

		if (mode === "conditional") {
			normalizedAppliesWhen = assertRoutingCondition(appliesWhen, `${skillName}: conditional companion "${companionSkill}" appliesWhen`);
		} else if (appliesWhen !== undefined) {
			throw new Error(`${skillName}: required companion "${companionSkill}" must not declare appliesWhen.`);
		}

		const companion: SkillCompanion = {
			skill: companionSkill,
			mode,
			...(normalizedAppliesWhen === undefined ? {} : {appliesWhen: normalizedAppliesWhen}),
		};

		return companion;
	});

	const companionNames = companions.map((companion) => companion.skill);
	if (new Set(companionNames).size !== companionNames.length) {
		throw new Error(`${skillName}: metadata.json field "companions" must not contain duplicates.`);
	}

	return companions;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// companion 선언의 해석
//
// @desc  `metadata.json`에서 companion을 읽어 반환하며, 선언이 없는 경우 빈 목록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const parseDependencyDeclaration = (skillName: string, metadata: unknown): DependencyDeclaration => {
	const metadataObject = assertMetadataObject(metadata, skillName);
	assertValidRoutingIdentifier(skillName, `${skillName}: skill name`);

	for (const retiredKey of ["extends", "progressiveDisclosure"] as const) {
		if (metadataObject[retiredKey] !== undefined) {
			throw new Error(
				`${skillName}: metadata.json field "${retiredKey}" is no longer supported. Every skill is progressive and declares "companions".`,
			);
		}
	}

	if (metadataObject.companions === undefined) return {skillNames: [], companions: []};

	const companions = parseCompanions(skillName, metadataObject.companions);

	for (const companion of companions) {
		assertValidRoutingIdentifier(companion.skill, `${skillName}: companion "${companion.skill}"`);
	}

	return {skillNames: companions.map((companion) => companion.skill), companions};
};
