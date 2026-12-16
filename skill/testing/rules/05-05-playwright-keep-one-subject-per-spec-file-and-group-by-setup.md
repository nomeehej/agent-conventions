---
title: Keep One Subject per Spec File and Group by Setup
titleKo: spec 파일 하나에 화면의 주제 하나를 담고 describe는 준비가 다른 사례에만 씁니다
impact: MEDIUM
impactDescription: 파일 이름으로 사례의 위치를 찾고 변경과 무관한 사례를 다시 실행하지 않습니다
appliesWhen:
  - spec 파일을 추가하거나 나누거나 합칠 때
  - 사례를 `test.describe`로 묶거나 그 묶음을 바꿀 때
tags: testing, playwright
---

## Keep One Subject per Spec File and Group by Setup

**Impact: MEDIUM (파일 이름으로 사례의 위치를 찾고 변경과 무관한 사례를 다시 실행하지 않습니다)**

spec 파일 하나에는 화면의 주제 하나를 담고 사례는 파일 맨 위에 둡니다.
Playwright가 실행할 사례를 파일 단위로 선택하고 리포트의 제목 앞에 파일 경로를 붙이기 때문입니다.

### 파일의 단위

폴더는 화면이고 파일은 그 화면의 주제입니다.
주제는 화면의 기능 하나이거나 사용자의 흐름 하나입니다.
파일 이름은 `<화면>-<주제>.<층>.spec.ts`이고 그 파일의 모든 사례를 나타냅니다.
주제가 하나인 화면은 `<화면>.<층>.spec.ts`로 둡니다.
새 사례는 이름이 맞는 파일에 먼저 둡니다.

| 사례의 관계 | 파일 |
| --- | --- |
| 서로 다른 기능을 다루고 한쪽의 실패가 다른 쪽과 무관합니다 | 기능마다 나눕니다 |
| 같은 기능이고 빈 상태, 오류, 권한 같은 조건만 다릅니다 | 그 기능의 파일에 둡니다 |
| 사례가 하나이고 같은 기능의 파일이 있습니다 | 그 파일에 둡니다 |

줄 수와 사례 수로 파일을 나누지 않습니다.
`test/`의 폴더와 러너의 수집 패턴은 `scope-place-tests-by-owner-and-separate-runner-globs`가 정합니다.

### describe

`test.describe`는 한 파일 안에서 준비가 다른 사례를 묶을 때만 씁니다.
준비는 응답, 역할, 창 크기, 테마, 시각처럼 사례가 시작하는 조건입니다.
그 준비는 describe 안의 `test.use`나 `beforeEach`에 둡니다.
describe의 제목에는 그 조건을 적습니다.
describe 안에 describe를 넣지 않습니다.

파일의 모든 사례를 감싸는 describe는 두지 않습니다.
파일 이름이 이미 주제를 나타내기 때문입니다.
`test.use`와 훅은 파일 맨 위에 두어도 파일의 모든 사례에 적용됩니다.
준비만 다르고 주제가 같은 사례는 파일을 나누지 않고 describe로 묶습니다.
태그로 선택하는 실행 묶음은 `scope-separate-test-level-from-suite-purpose`가 정합니다.

참고: [Playwright 문서: 파일 단위의 병렬 실행](https://playwright.dev/docs/test-parallel),
[Playwright 문서: 테스트 묶음](https://playwright.dev/docs/test-annotations#group-tests),
[Cypress 문서: spec 파일 하나에 담는
범위](https://docs.cypress.io/app/core-concepts/writing-and-organizing-tests#How-much-to-put-in-one-spec-file).

**Incorrect 1 (한 화면의 두 기능을 한 파일에 담고 describe로 나눕니다):**

<<< ../examples/playwright-keep-one-subject-per-spec-file-and-group-by-setup/01-incorrect.test.ts

**Correct 1 (기능마다 파일을 나누고 사례를 파일 맨 위에 둡니다):**

<<< ../examples/playwright-keep-one-subject-per-spec-file-and-group-by-setup/02-correct-1.test.ts
<<< ../examples/playwright-keep-one-subject-per-spec-file-and-group-by-setup/02-correct-2.test.ts

**Incorrect 2 (파일의 모든 사례를 주제 이름의 describe로 감쌉니다):**

<<< ../examples/playwright-keep-one-subject-per-spec-file-and-group-by-setup/03-incorrect.test.ts

**Correct 2 (창 크기가 다른 사례만 describe로 묶습니다):**

<<< ../examples/playwright-keep-one-subject-per-spec-file-and-group-by-setup/04-correct.test.ts

**Correct (기능이 둘인 화면은 파일을 나누고 주제가 하나인 화면은 화면 이름만 씁니다):**

<<< ../examples/playwright-keep-one-subject-per-spec-file-and-group-by-setup/05-correct.txt
