---
title: Run Every Story as a Test
titleKo: 모든 story의 테스트 실행과 `!test` 제외 기준
impact: HIGH
impactDescription: 부품의 상태가 하나씩 테스트를 거치고 빠진 story의 수와 이유가 남습니다
appliesWhen:
  - 부품 옆 `*.stories.tsx`에 story를 추가하거나 `tags`로 테스트에서 뺄 때
  - Vitest `storybook` project의 수집 범위나 story 테스트 결과를 정할 때
tags: story, test, vitest
---

## Run Every Story as a Test

**Impact: HIGH (부품의 상태가 하나씩 테스트를 거치고 빠진 story의 수와 이유가 남습니다)**

부품 옆 `*.stories.tsx`의 모든 story는 Storybook Vitest addon에서 테스트로 실행합니다.
`test` 태그가 기본으로 붙어 story마다 렌더 테스트가 됩니다.
`play`가 있으면 렌더 뒤에 함께 실행됩니다.
story 테스트는 `vitest run --project storybook`으로 실행합니다.
project를 두는 자리는 `setup-keep-env-and-api-addresses-out-of-the-build`가 정합니다.

story를 테스트로 쓰는 프로젝트에서 부품 층의 러너는 이 addon입니다.
프로젝트 계약의 층 표에 그렇게 적습니다.
story가 확인하는 상태를 다른 러너로 다시 확인하지 않습니다(`testing/scope-assign-one-runner-to-each-boundary`).

| 상황 | 처리 |
| --- | --- |
| 렌더와 `play`가 실패 없이 실행됨 | 태그를 달지 않습니다 |
| 테스트 브라우저에 없는 장치나 외부 시스템이 필요해 실패함 | 그 story에만 `tags: ["!test"]`와 이유 한 줄을 둡니다. meta에는 달지 않습니다 |
| 그 밖의 이유로 실패함 | story나 부품을 고칩니다. `!test`로 가리지 않습니다 |

보고에 적을 수는 `verify-build-storybook-and-run-story-tests`가 정합니다.

참고: [Storybook 문서: Vitest addon](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon).

**Incorrect 1 (달력을 여는 story를 이유 없이 테스트에서 뺍니다):**

<<< ../examples/test-run-every-story-as-a-test/01-incorrect.stories.tsx

**Correct 1 (태그 없이 두어 렌더와 `play`가 테스트로 실행됩니다):**

<<< ../examples/test-run-every-story-as-a-test/02-correct.stories.tsx

**Correct (카메라가 필요한 story만 이유와 함께 뺍니다):**

<<< ../examples/test-run-every-story-as-a-test/03-correct.stories.tsx
