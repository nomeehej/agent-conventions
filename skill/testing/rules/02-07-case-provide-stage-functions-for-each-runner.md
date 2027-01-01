---
layer: full
readWhen: 단계 함수 파일을 만들거나 러너를 올릴 때
---

# Given, When, Then 함수를 내보내는 러너별 지원 파일

`Given`, `When`, `Then`은 `test/_fixture/scenario.ts`가 내보냅니다.

Vitest와 Playwright에는 이 함수가 없으므로 지원 파일이 없으면 만듭니다.
러너에 맞는 아래 예제를 복사하고 별도 패키지는 설치하지 않습니다.

## 함수의 동작

| 상황 | 동작 |
| --- | --- |
| 단계 함수를 부름 | 문장을 `GIVEN 문장`처럼 이름과 함께 남깁니다. 테스트의 코드를 감싸지 않습니다 |
| 앞 단계로 돌아가거나 같은 단계를 다시 씀 | 오류를 던집니다. `When`이 되풀이되는 테스트는 바로 실패합니다 |
| `Given`이나 `When`이 없음 | 허용합니다 |
| 실패한 테스트를 다시 실행함 | 앞 시도의 단계를 남기지 않습니다 |

## 러너별 차이

| 러너 | 단계가 나오는 곳 | 구현 |
| --- | --- | --- |
| Playwright | 리포트와 trace의 step 목록 | 늘 통과하는 `expect`의 메시지로 문장을 남깁니다 |
| Vitest | 실패한 오류 메시지의 앞 | 문장을 모아 두고 `onTestFailed`에서 붙입니다. 마지막 단계에는 `✗`를, 앞 단계에는 `✓`를 적습니다 |

- Playwright의 함수는 `test.step`을 쓰지 않습니다.
  `await` 없이 부른 step은 리포트에서 그 단계의 첫 동작보다 뒤에 나오기 때문입니다.
- Vitest의 함수는 `test.concurrent` 안에서 오류를 던집니다.
  동시에 도는 테스트는 지금 실행 중인 테스트를 구별할 수 없기 때문입니다.
- Vitest의 함수는 Vitest 5의 `TestRunner.getCurrentTest`를 씁니다.
  주 버전을 올리면 실패하는 테스트로 목록이 나오는지 확인합니다.

## 이름과 문장

- 함수 이름은 대문자로 시작합니다.
  동적 import는 `then`을 내보낸 모듈을 Promise처럼 다루므로 Vitest가 그 파일을 열지 못합니다.
  typescript 2.3의 `camelCase`를 이 셋에는 적용하지 않습니다.
- 단계 함수는 이 셋만 둡니다. 값만 바꿔 되풀이하는 표는 `test.each`나 반복문으로 씁니다.
- 던지는 오류의 문장은 영어로 씁니다. 러너의 오류와 함께 출력되기 때문입니다.
- 한 패키지가 두 러너를 함께 쓰면 `scenario-playwright.ts`와 `scenario-vitest.ts`로 나눕니다.

단계의 문장과 테스트를 나누는 기준은 2.1이 정합니다.

참고: [Playwright 문서: expect의 메시지](https://playwright.dev/docs/test-assertions#custom-expect-message),
[Vitest 문서: onTestFailed](https://vitest.dev/api/hooks#ontestfailed),
[MDN: then을 내보낸 모듈의 동적
import](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import#module_namespace_object).

**Correct (Playwright에서는 `expect`의 메시지로 문장을 리포트에 남깁니다):**

```ts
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

export const Given = createStage("GIVEN");
export const When = createStage("WHEN");
export const Then = createStage("THEN");
```

**Correct (Vitest에서는 문장을 모아 두었다가 실패한 오류 앞에 붙입니다):**

```ts
// test/_fixture/scenario.ts
import { TestRunner } from "vitest";

const stage_labels = ["GIVEN", "WHEN", "THEN"] as const;

type StageLabel = (typeof stage_labels)[number];

const stagesByTest = new WeakMap<WeakKey, { label: StageLabel; sentence: string }[]>();

// -----------------------------------------------------------------------------------------------------------------------------------------
// 단계 함수 생성
//
// @desc        단계의 문장을 저장하는 함수를 반환합니다.
// @constraint  테스트가 실패한 경우, 오류 메시지의 앞에 단계의 목록을 추가합니다.
// @caution     재시도는 같은 테스트 객체로 실행되므로, 시도가 끝날 때마다 저장된 단계를 삭제합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const createStage = (label: StageLabel) => (sentence: string): void => {
	const test = TestRunner.getCurrentTest();
	if (!test || test.concurrent) throw new Error("Given, When and Then work only inside a test that does not run concurrently.");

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

			if (error) error.message = `${list.join("\n")}\n\n${error.message}`;
		});
	}
	if (lastStage && stage_labels.indexOf(label) <= stage_labels.indexOf(lastStage.label)) {
		throw new Error(`${label} cannot follow ${lastStage.label}. Split the test when it checks more than one action.`);
	}
};

export const Given = createStage("GIVEN");
export const When = createStage("WHEN");
export const Then = createStage("THEN");
```
