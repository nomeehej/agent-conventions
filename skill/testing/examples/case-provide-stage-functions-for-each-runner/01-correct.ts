// test/_fixture/scenario.ts
import { expect, test } from "@playwright/test";

import type { TestInfo } from "@playwright/test";

const stage_labels = ["GIVEN", "WHEN", "THEN"] as const;

type StageLabel = (typeof stage_labels)[number];

const lastLabelByTest = new WeakMap<TestInfo, StageLabel>();

const createStage = (label: StageLabel) => (sentence: string): void => {
	const testInfo = test.info();
	const lastLabel = lastLabelByTest.get(testInfo);

	// 문장은 늘 통과하는 expect의 메시지로 리포트에 남깁니다.
	// test.step은 await 없이 부르면 그 단계의 첫 동작보다 뒤에 나옵니다.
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
