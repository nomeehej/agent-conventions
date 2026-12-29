---
title: Describe One Observable Behavior
titleKo: 조건과 결과를 적는 테스트 제목과 Given, When, Then 단계
impact: HIGH
impactDescription: 실패한 제목만으로 깨진 동작과 필요한 사전조건을 찾을 수 있습니다
appliesWhen:
  - 테스트 제목, 본문 단계, describe, step을 추가하거나 시나리오를 나눌 때
  - Given, When, Then의 문장이나 순서를 바꿀 때
tags: testing, case
---

## Describe One Observable Behavior

**Impact: HIGH (실패한 제목만으로 깨진 동작과 필요한 사전조건을 찾을 수 있습니다)**

제목은 조건과 관찰 가능한 결과를 설명합니다.
테스트 하나는 행동 하나와 그 행동에 필요한 준비, 검증을 담습니다.
표시 계약 하나에 속한 여러 필드나 부수효과는 같은 테스트에서 함께 단언할 수 있습니다.

한국어 제목과 단계 문장은 `~합니다`, `~입니다`로 끝나는 완결된 문장입니다.
`describe`의 제목은 준비 조건의 이름이므로 명사구로 씁니다.

### 단계 표기

integration과 E2E 사례는 `Given("...")`, `When("...")`, `Then("...")`으로 단계를 나눕니다.
코드를 읽지 않고 문장만 이어 읽어도 상황을 알 수 있고, 같은 문장이 실행 결과에도 나오기 때문입니다.
러너가 Playwright이든 Vitest이든 표기는 같습니다.
세 함수는 프로젝트의 지원 파일에서 가져옵니다.
파일이 없으면 `case-provide-stage-functions-for-each-runner`대로 만듭니다.
unit, component, 골든 테스트에는 단계를 두지 않고 빈 줄로 준비, 실행, 단언을 나눕니다.

| 단계 | 담는 내용 |
| --- | --- |
| `Given` | 입력, 응답 덮어쓰기, 세션, 준비 완료 대기 등 사전조건 |
| `When` | 검증할 이동, 사용자 액션 |
| `Then` | 반환값, DOM, URL 등 관찰 가능한 결과의 단언 |

- 단계의 첫 줄에 함수를 부르고 그 단계의 코드를 바로 아래에 씁니다. 단계 사이에는 빈 줄을 둡니다.
- 준비 코드가 없으면 `Given` 없이 `When`, `Then`만 씁니다.
- 이미 그려진 상태만 확인하면 `Given`, `Then`만 남길 수 있습니다.
- 짧다는 이유로 실제 존재하는 단계를 숨기지 않습니다. 빈 단계를 채우려고 불필요한 코드를 만들지도 않습니다.
- `page.goto`는 이동이 검증 대상이면 `When`, 다른 동작의 준비이면 `Given`입니다.
- fixture와 `test.use`가 준비한 조건은 `Given`에 문장만 적습니다. 문장을 위해 별칭을 만들지 않습니다.
- fixture, 훅, handler 선언과 러너 설정에는 단계를 두지 않습니다.
- 인자는 리터럴로 호출에 바로 넘깁니다. 값을 담으려고 변수를 만들지 않습니다.
- 문장이 코드와 맞는지는 실행으로 확인되지 않습니다. 단계의 코드를 고치면 문장도 함께 확인합니다.
- `// GIVEN` 같은 주석으로 단계를 나누지 않습니다. 실행 결과에 나오지 않기 때문입니다.
- Cucumber나 별도 BDD 러너를 추가하지 않습니다.

### 행동이 여럿인 사례

한 테스트에서 각 단계는 `Given`, `When`, `Then` 순서로 한 번씩만 씁니다.
`When`을 되풀이하면 제목만으로 어느 행동이 깨졌는지 알 수 없기 때문입니다.
순서를 어기거나 단계를 다시 쓰면 함수가 오류를 던집니다.

| 사례 | 쓰는 법 |
| --- | --- |
| 행동마다 확인할 결과가 따로 있음 | 행동마다 테스트를 나눕니다. 앞 행동을 되풀이하지 않고 `Given`에서 그 행동 직전의 상태로 바로 시작합니다 |
| 같은 행동에 입력만 다름 | 입력별로 이름이 남는 매개변수화를 사용합니다 |
| 끝까지 이어져야 뜻이 있는 여정 | 여정 전체를 `When` 하나에 담고 마지막 결과를 `Then`에서 단언합니다 |
| 행동 하나의 결과가 여럿 | `Then` 하나에 단언을 여럿 둡니다 |

직전의 상태는 주소, fixture, mock으로 만듭니다.
이 셋으로 만들 수 없는 상태만 `Given`에서 화면을 조작해 만듭니다.
긴 여정도 `test.step`으로 나누지 않습니다.
단계를 결과서로 읽는 프로젝트에서는 파서가 지원하는 형식을 유지합니다.

참고: [Software Engineering at Google: 동작 중심 테스트 구조, given, when,
then](https://abseil.io/resources/swe-book/html/ch12.html#structure_tests_to_emphasize_behaviors),
[Vitest 문서: 테스트 하나에 동작 하나](https://vitest.dev/guide/learn/testing-in-practice#one-behavior-per-test),
[Cucumber 문서: Gherkin의 Given, When, Then](https://cucumber.io/docs/gherkin/reference/),
[Automation Panda: When과 Then이
여럿인 시나리오](https://automationpanda.com/2018/02/03/are-gherkin-scenarios-with-multiple-when-then-pairs-okay/).

**Incorrect 1 (이름만으로 어떤 조건이 깨졌는지 알 수 없습니다):**

<<< ../examples/case-describe-one-observable-behavior/01-incorrect.test.ts

**Correct 1 (제목에 조건과 결과를 쓰고 빈 줄로 실행과 단언을 나눕니다):**

<<< ../examples/case-describe-one-observable-behavior/02-correct.test.ts

**Incorrect 2 (독립된 두 표시 계약을 한 테스트에 합칩니다):**

<<< ../examples/case-describe-one-observable-behavior/03-incorrect.test.ts

**Correct 2 (표시 계약마다 테스트를 나눕니다):**

<<< ../examples/case-describe-one-observable-behavior/04-correct.test.ts

**Incorrect 3 (주석으로 단계를 나눠 테스트가 깨져도 문장이 결과에 나오지 않습니다):**

<<< ../examples/case-describe-one-observable-behavior/05-incorrect.test.ts

**Correct 3 (같은 문장을 `Given`, `When`, `Then` 함수에 넘깁니다):**

<<< ../examples/case-describe-one-observable-behavior/06-correct.test.ts

**Incorrect 4 (`When`과 `Then`을 되풀이해 행동 셋을 한 테스트에 담습니다):**

<<< ../examples/case-describe-one-observable-behavior/07-incorrect.test.ts

**Correct 4 (행동마다 테스트를 나누고 그 행동 직전의 주소에서 시작합니다):**

<<< ../examples/case-describe-one-observable-behavior/08-correct.test.ts

**Correct (이어져야 뜻이 있는 여정은 전체를 `When` 하나에 담고 마지막 결과만 단언합니다):**

<<< ../examples/case-describe-one-observable-behavior/09-correct.test.ts
