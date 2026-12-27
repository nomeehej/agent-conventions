# Place Tests by Owner and Separate Runner Globs

**Impact: MEDIUM (테스트 위치를 예측할 수 있고 다른 러너의 파일이 잘못 실행되지 않습니다)**

함수 테스트는 대상 함수 가까이에, 화면과 여정 테스트는 소유 화면을 찾기 쉬운 위치에 둡니다.
여러 러너가 있으면 파일 이름과 수집 패턴을 함께 정해 서로의 테스트를 실행하지 않게 합니다.

### 파일 배치

| 파일 | 배치 기준 |
| --- | --- |
| 함수 테스트 | 대상 소유자 가까이(`src/**/*.test.ts`)에 둡니다. 이름 앞에 경계가 없는 `<대상>.test.ts`는 unit만 담습니다 |
| UI가 없는 코드의 integration | 대상 옆 `<대상>.integration.test.ts`로 둡니다. 경계를 나타내는 별칭(`*.route.test.ts` 등)은 프로젝트 문서가 정합니다 |
| UI가 없는 코드의 E2E | 대상 옆 `<대상>.e2e.test.ts`로 둡니다 |
| 골든 기준값 테스트 | 함수 테스트와 수집 project를 나누려고 `test/_golden/`에 모읍니다 |
| 부품 story | 부품 옆(`<부품>.stories.tsx`)에 둡니다. Vitest `storybook` project가 수집합니다 |
| 흉내 낸 DOM의 부품 테스트 | 부품 옆 `<부품>.test.tsx`로 둡니다 |
| story가 아닌 브라우저 부품 테스트 | 부품 옆 `<부품>.browser.test.tsx`로 둡니다 |
| 흉내 낸 DOM의 화면 테스트 | `test/<화면>/<화면>-<주제>.screen.test.ts`로 둡니다 |
| 화면, 앱 여정 | 프로젝트에 구조가 없으면 `test/<화면>/<화면>-<주제>.integration.spec.ts`, `<화면>-<주제>.e2e.spec.ts`로 둡니다. 파일 하나의 범위는 `playwright-keep-one-subject-per-spec-file-and-group-by-setup`이 정합니다. `test/`의 폴더는 화면이나 여정의 이름을 따르고 부품 이름 폴더를 두지 않습니다 |
| fixture, 지원 파일 | 여러 테스트가 쓰므로 `test/_fixture/`에 모읍니다. 파일 하나의 범위는 `playwright-keep-one-subject-per-support-file`이 정합니다 |

폴더 번호, 케이스 ID, 별칭, 실제 폴더 이름은 프로젝트 문서가 정합니다.
단순 이동을 이유로 무관한 테스트와 프로덕션 파일을 재배치하지 않습니다.

### 파일 이름과 수집 패턴

파일 이름은 무엇을 올리는 테스트인지 나타냅니다.
앱 조립, 저장소, 프로세스, 화면을 올리는 테스트는 이름에 경계를 적고 `<대상>.test.ts`에 두지 않습니다.
러너의 project도 이름에 맞춰 나눕니다.

| 수집 패턴 | 함께 걸리는 파일 | 처리 |
| --- | --- | --- |
| `src/**/*.test.ts` | `*.integration.test.ts`, `*.e2e.test.ts` | unit project에서는 둘을 빼고 각자의 project에서 수집합니다 |
| `src/**/*.test.tsx` | `*.browser.test.tsx` | 흉내 낸 DOM project에서 뺍니다 |
| Playwright의 `testMatch` | `test/`의 `*.screen.test.ts` | Vitest만 수집하도록 `testMatch`를 `*.spec.ts` 파일로 좁힙니다 |

### `storybook` project

story를 테스트로 쓰는 프로젝트는 `storybook` project를 루트 vite 설정의 `test.projects`에 unit, golden과 나란히 둡니다.
`.storybook/vite.config.ts`에 두면 Vitest가 읽지 않습니다.
`storybook` project는 `extends: true`로 루트 vite 설정을 물려받습니다.
루트 `test` 설정도 물려받으므로 unit 전용 `setupFiles`, `environment`는 unit project 안에 둡니다.
스크립트는 `--project`로 지정해 둡니다.
`--project` 없는 `vitest run`은 브라우저 project까지 함께 실행합니다.

참고: [Vitest 문서: 테스트 파일 배치](https://vitest.dev/guide/learn/testing-in-practice#file-layout),
[Vitest 문서: project별 설정과 수집 패턴](https://vitest.dev/guide/projects),
[Playwright 문서: project의 testMatch와 testIgnore](https://playwright.dev/docs/test-projects),
[Storybook 문서: Vitest addon](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon).

**Incorrect 1 (역할이 섞여 어떤 러너가 읽는지 알기 어렵습니다):**

```txt
test/
  format-quantity.spec.ts
  reports.spec.ts
  helpers.spec.ts

Vitest include: test/**/*.spec.ts
Playwright testMatch: test/**/*.spec.ts
```

**Correct 1 (파일 위치와 수집 범위를 함께 정합니다):**

```txt
src/util/number/format-quantity.test.ts
src/service/msw/handlers.test.ts
src/component/ui/date-picker/date-picker.stories.tsx
test/_golden/order-rows.test.ts
test/reports/reports.integration.spec.ts
test/reports/reports.e2e.spec.ts
test/_fixture/reports.ts

Vitest projects(루트 vite.config.ts의 test.projects): unit src/**/*.test.ts, golden test/_golden/**/*.test.ts, storybook src/component/**/*.stories.tsx
Vitest scripts: test:unit vitest run --project unit, test:component vitest run --project storybook
Playwright testMatch: test/**/*.integration.spec.ts, test/**/*.e2e.spec.ts
```

> 나머지 예시와 예외는 [full rule](../rules/01-03-scope-place-tests-by-owner-and-separate-runner-globs.md)에 있습니다.
