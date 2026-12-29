// test/_fixture/scenario.ts
import { TestRunner } from "vitest";

const stage_labels = ["GIVEN", "WHEN", "THEN"] as const;

type StageLabel = (typeof stage_labels)[number];

const stagesByTest = new WeakMap<WeakKey, { label: StageLabel; sentence: string }[]>();

// ----------------------------------------------------------------------------------------
// 시나리오 단계
//
// 한 테스트에서 GIVEN, WHEN, THEN을 이 순서로 한 번씩만 받습니다. 테스트가 실패하면 지나온
// 단계의 목록을 오류 메시지 앞에 붙입니다.
//
// 재시도는 같은 테스트 객체로 다시 실행됩니다. 그래서 시도가 끝날 때마다 단계를 지웁니다.
// ----------------------------------------------------------------------------------------
const createStage = (label: StageLabel) => (sentence: string): void => {
	const test = TestRunner.getCurrentTest();
	if (!test || test.concurrent) {
		throw new Error("Given, When and Then work only inside a test that does not run concurrently.");
	}

	const stages = stagesByTest.get(test) ?? [];
	const lastStage = stages.at(-1);

	stages.push({ label, sentence });
	if (!lastStage) {
		stagesByTest.set(test, stages);
		test.context.onTestFinished(() => {
			stagesByTest.delete(test);
		});
		test.context.onTestFailed(({ task }) => {
			const error = task.result?.errors?.at(-1);
			const list = stages.map((stage, index) => `${index === stages.length - 1 ? "✗" : "✓"} ${stage.label} ${stage.sentence}`);
			if (error) {
				error.message = `${list.join("\n")}\n\n${error.message}`;
			}
		});
	}
	if (lastStage && stage_labels.indexOf(label) <= stage_labels.indexOf(lastStage.label)) {
		throw new Error(`${label} cannot follow ${lastStage.label}. Split the test when it checks more than one action.`);
	}
};

// [!code ++]
export const Given = createStage("GIVEN");
// [!code ++]
export const When = createStage("WHEN");
// [!code ++]
export const Then = createStage("THEN");
