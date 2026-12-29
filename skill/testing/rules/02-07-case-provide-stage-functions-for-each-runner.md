---
title: Provide Stage Functions for Each Runner
titleKo: Given, When, Then 함수를 내보내는 러너별 지원 파일
impact: HIGH
impactDescription: 테스트가 깨지면 어느 단계까지 지나왔는지 문장으로 읽을 수 있습니다
appliesWhen:
  - Given, When, Then을 내보내는 지원 파일을 만들거나 고칠 때
  - Vitest나 Playwright를 처음 두거나 주 버전을 올릴 때
  - 제외: 이미 있는 함수를 테스트에서 부르기만 하는 경우
tags: testing, case, vitest, playwright
---

## Provide Stage Functions for Each Runner

**Impact: HIGH (테스트가 깨지면 어느 단계까지 지나왔는지 문장으로 읽을 수 있습니다)**

`Given`, `When`, `Then`은 프로젝트의 지원 파일 `test/_fixture/scenario.ts`가 내보냅니다.
Vitest와 Playwright에는 이 함수가 없기 때문입니다.
러너에 맞는 아래 예제를 복사하고 별도 패키지는 설치하지 않습니다.

### 함수의 동작

| 상황 | 동작 |
| --- | --- |
| 단계 함수를 부름 | 문장을 `GIVEN 문장`처럼 이름과 함께 남깁니다. 테스트의 코드를 감싸지 않습니다 |
| 앞 단계로 돌아가거나 같은 단계를 다시 씀 | 오류를 던집니다. `When`이 되풀이되는 테스트는 바로 실패합니다 |
| `Given`이나 `When`이 없음 | 허용합니다 |
| 실패한 테스트를 다시 실행함 | 앞 시도의 단계를 남기지 않습니다 |

### 러너별 차이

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

### 이름과 문장

- 함수 이름은 대문자로 시작합니다.
  동적 import는 `then`을 내보낸 모듈을 Promise처럼 다루므로 Vitest가 그 파일을 열지 못합니다.
  `typescript/naming-use-consistent-file-and-symbol-naming`의 `camelCase`를 이 셋에는 적용하지 않습니다.
- 단계 함수는 이 셋만 둡니다. 값만 바꿔 되풀이하는 표는 `test.each`나 반복문으로 씁니다.
- 던지는 오류의 문장은 영어로 씁니다. 러너의 오류와 함께 출력되기 때문입니다.
- 한 패키지가 두 러너를 함께 쓰면 `scenario-playwright.ts`와 `scenario-vitest.ts`로 나눕니다.

단계의 문장과 테스트를 나누는 기준은 `case-describe-one-observable-behavior`가 정합니다.

참고: [Playwright 문서: expect의 메시지](https://playwright.dev/docs/test-assertions#custom-expect-message),
[Vitest 문서: onTestFailed](https://vitest.dev/api/hooks#ontestfailed),
[MDN: then을 내보낸 모듈의 동적
import](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import#module_namespace_object).

**Correct (Playwright에서는 `expect`의 메시지로 문장을 리포트에 남깁니다):**

<<< ../examples/case-provide-stage-functions-for-each-runner/01-correct.ts

**Correct (Vitest에서는 문장을 모아 두었다가 실패한 오류 앞에 붙입니다):**

<<< ../examples/case-provide-stage-functions-for-each-runner/02-correct.ts

**Correct (Vitest에서 `Then`의 단언이 실패하면 지나온 단계와 멈춘 단계가 오류 앞에 나옵니다):**

<<< ../examples/case-provide-stage-functions-for-each-runner/03-correct.txt
