---
title: Keep One Subject per Support File
titleKo: 지원 파일의 주제별 분리와 함수, 값 형태의 내보내기
impact: MEDIUM
impactDescription: 파일 이름으로 준비와 locator의 위치를 찾고 한 주제를 한 파일에서 고칩니다
appliesWhen:
  - `test/_fixture/`에 파일을 추가하거나 나누거나 합칠 때
  - 여러 spec이 함께 쓰는 locator, 화면 조작, 준비 코드의 형태를 정할 때
tags: testing, playwright
---

## Keep One Subject per Support File

**Impact: MEDIUM (파일 이름으로 준비와 locator의 위치를 찾고 한 주제를 한 파일에서 고칩니다)**

지원 파일 하나에는 주제 하나를 담고 함수와 값으로 내보냅니다.
spec을 쓰는 사람이 파일 이름으로 주제를 찾고 그 주제의 준비와 locator를 한 파일에서 읽기 때문입니다.
지원 파일은 여러 spec이 함께 쓰는 locator, 화면 조작, 준비, 값을 담은 `test/_fixture/`의 파일입니다.

### 파일의 단위

파일 이름은 주제이고 그 파일이 내보내는 모든 이름을 나타냅니다.
파일의 위치는 그 코드를 쓰는 spec의 범위로 정합니다.

| 쓰는 범위 | 위치 |
| --- | --- |
| spec 파일 하나 | 그 spec 파일 안에 둡니다 |
| 화면의 주제 하나를 다루는 여러 spec 파일 | `test/_fixture/<화면>-<주제>.ts`에 둡니다 |
| 한 화면의 여러 주제 | `test/_fixture/<화면>.ts`에 둡니다 |
| 여러 화면 | `test/_fixture/<부품이나 절차>.ts`에 둡니다 |

화면의 주제에는 spec 파일의 주제와 같은 이름을 씁니다.
한 주제의 locator, 화면 조작, 준비, 값은 한 파일에 함께 둡니다.
파일의 한 부분만 쓰는 spec과 다른 부분만 쓰는 spec이 따로 있으면 그 경계에서 파일을 나눕니다.
`utils.ts`, `helpers.ts`, `common.ts`처럼 주제가 없는 이름의 파일은 만들지 않습니다.
줄 수와 내보내는 이름의 수로 파일을 나누지 않습니다.
사례마다 다른 응답은 지원 파일이 아니라 spec에서 덮습니다.

### 형태

지원 파일은 함수와 값을 내보내고 page object 클래스를 만들지 않습니다.
locator, 화면 조작, 준비, 값을 모두 같은 형태로 내보내기 때문입니다.
locator를 주는 함수와 화면을 조작하는 함수는 `page`를 첫 인자로 받습니다.
나머지 인자는 `typescript/functions-use-named-object-params-for-complex-signatures`를 따릅니다.
spec은 필요한 이름만 가져오고 객체를 만들지 않습니다.
Playwright 문서의 page object는 클래스입니다.
이 규칙은 같은 단위를 함수와 값으로 둡니다.

주제가 파일이므로 함수마다 파일을 두지 않습니다.
`typescript/functions-give-each-function-its-own-file`의 함수 하나당 파일 하나는 지원 파일에 적용하지 않습니다.
절차 하나만 담은 파일에는 그 함수의 이름을 파일 이름으로 씁니다.
세션과 자원 수명을 묶는 `test.extend`의 fixture도 주제 하나인 지원 파일에 둡니다.

### 관련 규칙

- `playwright-share-fixtures-and-page-objects-at-real-boundaries`: spec 파일 안에 둘지 지원 파일로 올릴지의 기준
- `network-compose-generated-contracts-through-owned-builders`: 응답의 정상 본문과 endpoint handler의 위치

참고: [Cypress 문서: 함수로 쓸 수 있는지 먼저
묻기](https://docs.cypress.io/api/cypress-api/custom-commands#Best-Practices),
[Grafana 저장소: 지원 파일 하나에 책임
하나](https://github.com/grafana/grafana/blob/main/e2e-playwright/dashboard-new-layouts/AGENTS.md#helpers-reference),
[Playwright 문서: page object의 단위](https://playwright.dev/docs/pom).

**Incorrect 1 (보고서 화면의 함수와 날짜 선택 부품의 함수를 `helpers.ts`에 모읍니다):**

<<< ../examples/playwright-keep-one-subject-per-support-file/01-incorrect.ts

**Correct 1 (화면의 파일과 부품의 파일로 나누고 파일 이름에 주제를 적습니다):**

<<< ../examples/playwright-keep-one-subject-per-support-file/02-correct-1.ts
<<< ../examples/playwright-keep-one-subject-per-support-file/02-correct-2.ts

**Incorrect 2 (주문 화면의 locator를 클래스에 담고 spec이 객체를 만듭니다):**

<<< ../examples/playwright-keep-one-subject-per-support-file/03-incorrect-1.ts
<<< ../examples/playwright-keep-one-subject-per-support-file/03-incorrect-2.test.ts

**Correct 2 (같은 locator를 `page`를 받는 함수로 내보내고 spec이 그 함수를 가져옵니다):**

<<< ../examples/playwright-keep-one-subject-per-support-file/04-correct-1.ts
<<< ../examples/playwright-keep-one-subject-per-support-file/04-correct-2.test.ts

**Correct (화면, 화면의 주제, 부품, 절차마다 지원 파일을 하나씩 둡니다):**

<<< ../examples/playwright-keep-one-subject-per-support-file/05-correct.txt
