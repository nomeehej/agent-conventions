// test/_fixture/scenario.ts
import { expect, test } from "@playwright/test";

import type { TestInfo } from "@playwright/test";

const stage_labels = ["GIVEN", "WHEN", "THEN"] as const;

type StageLabel = (typeof stage_labels)[number];

const lastLabelByTest = new WeakMap<TestInfo, StageLabel>();

// -----------------------------------------------------------------------------------------------------------------------------------------
// 단계 함수 생성
//
// @desc        단계의 문장을 리포트에 기록하는 함수를 반환합니다.
// @constraint  단계의 순서가 잘못된 경우, 오류를 발생시킵니다.
// @caution     test.step은 await 없이 호출하면 단계의 첫 동작보다 뒤에 기록되므로, expect의 메시지를 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const createStage = (label: StageLabel) => (sentence: string): void => {
	const testInfo = test.info();
	const lastLabel = lastLabelByTest.get(testInfo);

	expect(true, `${label} ${sentence}`).toBe(true);
	if (lastLabel !== undefined && stage_labels.indexOf(label) <= stage_labels.indexOf(lastLabel)) {
		throw new Error(`${label} cannot follow ${lastLabel}. Split the test when it checks more than one action.`);
	}

	lastLabelByTest.set(testInfo, label);
};

// [!code ++]
export const Given = createStage("GIVEN");
// [!code ++]
export const When = createStage("WHEN");
// [!code ++]
export const Then = createStage("THEN");
