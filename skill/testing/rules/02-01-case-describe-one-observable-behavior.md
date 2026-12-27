---
title: Describe One Observable Behavior
titleKo: 조건과 결과를 적는 테스트 제목과 integration, E2E의 구간 주석
impact: HIGH
impactDescription: 실패한 제목만으로 깨진 동작과 필요한 사전조건을 찾을 수 있습니다
appliesWhen:
  - 테스트 제목, 본문 구간, describe, step을 추가하거나 시나리오를 나눌 때
  - GIVEN, WHEN, THEN 주석을 새로 쓰거나 그 형식을 바꿀 때
tags: testing, case
---

## Describe One Observable Behavior

**Impact: HIGH (실패한 제목만으로 깨진 동작과 필요한 사전조건을 찾을 수 있습니다)**

제목은 조건과 관찰 가능한 결과를 설명합니다.
테스트 하나는 그 동작에 필요한 준비, 실행, 검증을 담습니다.
표시 계약 하나에 속한 여러 필드나 부수효과는 같은 테스트에서 함께 단언할 수 있습니다.

### 시나리오 표기

integration과 E2E 사례의 기본 표기는 `// GIVEN 설명`처럼 라벨과 설명을 한 줄에 쓴 주석입니다.
러너가 Playwright이든 Vitest이든 같습니다.
라벨 뒤 같은 줄에 그 사례의 조건, 행동, 결과를 프로젝트 주석 언어의 짧은 구로 적습니다.
unit과 골든 테스트에는 구간 주석을 달지 않고 빈 줄로 준비, 실행, 단언을 나눕니다.

| 구간 | 담는 내용 |
| --- | --- |
| GIVEN | 입력, 응답 덮어쓰기, 세션, 준비 완료 대기 등 사전조건 |
| WHEN | 검증할 이동, 사용자 액션 |
| THEN | 반환값, DOM, URL 등 관찰 가능한 결과의 단언 |

- 준비 코드가 없으면 GIVEN 없이 WHEN, THEN만 씁니다.
- 이미 그려진 상태만 확인하면 GIVEN, THEN만 남길 수 있습니다.
- 짧다는 이유로 실제 존재하는 구간을 숨기지 않습니다. 빈 구간을 채우려고 불필요한 코드를 만들지도 않습니다.
- `page.goto`는 이동이 검증 대상이면 WHEN, 다른 동작의 준비이면 GIVEN입니다.
- fixture와 `test.use`가 준비한 조건은 GIVEN에 출처만 적습니다. 주석을 위해 별칭을 만들지 않습니다.
- fixture, handler, story 선언과 러너 설정 자체에는 실행 사례처럼 세 구간을 붙이지 않습니다.
- 인자는 리터럴로 호출에 바로 넘깁니다. 값을 담으려고 변수를 만들지 않습니다.
- GIVEN, WHEN, THEN 주석을 위해 Cucumber나 별도 BDD 러너를 추가하지 않습니다.

### 여러 단계와 결과서

독립적인 실패 원인이면 테스트를 나누거나 입력별로 이름이 남는 매개변수화를 사용합니다.
같은 여정의 여러 바퀴는 시나리오 문장이 있는 `test.step`으로 나눕니다.
첫 바퀴도 step으로 씁니다.
모든 바퀴가 함께 쓰는 준비만 step 밖의 GIVEN에 둡니다.
GIVEN, WHEN, THEN 표시는 step 안에 다시 붙이지 않습니다.
step 이름이 각 바퀴의 시나리오 문장이고 step 안은 행동과 검증이기 때문입니다.
WHEN과 THEN 주석을 되풀이해 바퀴를 나누지 않습니다.
주석과 step을 결과서로 읽는 프로젝트에서는 파서가 지원하는 형식을 유지합니다.

참고: [Software Engineering at Google: 동작 중심 테스트 구조, given, when,
then](https://abseil.io/resources/swe-book/html/ch12.html#structure_tests_to_emphasize_behaviors),
[Vitest 문서: 테스트 하나에 동작 하나](https://vitest.dev/guide/learn/testing-in-practice#one-behavior-per-test),
[Cucumber 문서: Gherkin의 Given, When, Then](https://cucumber.io/docs/gherkin/reference/).

**Incorrect 1 (이름만으로 어떤 조건이 깨졌는지 알 수 없습니다):**

<<< ../examples/case-describe-one-observable-behavior/01-incorrect.test.ts

**Correct 1 (제목에 조건과 결과를 쓰고 빈 줄로 실행과 단언을 나눕니다):**

<<< ../examples/case-describe-one-observable-behavior/02-correct.test.ts

**Incorrect 2 (독립된 두 표시 계약을 한 테스트에 합칩니다):**

<<< ../examples/case-describe-one-observable-behavior/03-incorrect.test.ts

**Correct 2 (표시 계약마다 테스트를 나눕니다):**

<<< ../examples/case-describe-one-observable-behavior/04-correct.test.ts

**Correct (E2E 사례는 GIVEN, WHEN, THEN 한 줄 주석으로 구간을 나눕니다):**

<<< ../examples/case-describe-one-observable-behavior/05-correct.test.ts

**Correct (같은 여정의 바퀴마다 시나리오 문장이 있는 `test.step`으로 나누고 함께 쓰는 준비만 GIVEN에 둡니다):**

<<< ../examples/case-describe-one-observable-behavior/06-correct.test.ts
