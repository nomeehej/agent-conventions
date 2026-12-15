---
title: Assign One Runner to Each Boundary
titleKo: 층 하나에 러너 하나를 둡니다
impact: HIGH
impactDescription: 같은 계약을 어느 러너로 쓸지 선택하는 일과 두 러너에 겹쳐 쓰는 일을 없앱니다
appliesWhen:
  - 정해진 층의 테스트를 어느 러너로 쓸지 정하거나 같은 대상을 두 러너가 테스트할 때
  - 부품을 Playwright로 열 때
tags: testing, scope, runner
---

## Assign One Runner to Each Boundary

**Impact: HIGH (같은 계약을 어느 러너로 쓸지 선택하는 일과 두 러너에 겹쳐 쓰는 일을 없앱니다)**

실행 경계 하나는 러너 하나가 맡습니다.
같은 층의 같은 대상을 두 러너로 테스트하지 않습니다.

| 대상 | 실행 경계 | 러너 |
| --- | --- | --- |
| 함수와 모듈 | unit | Vitest |
| 부품 하나 | component | Storybook Vitest addon |
| 화면 하나 | integration | Playwright |
| 앱 | 앱 E2E | Playwright |
| UI가 없는 코드 | unit, integration, E2E | Vitest |

Storybook Vitest addon은 story를 실제 브라우저에서 실행합니다.
그래서 브라우저가 필요하다는 이유로 부품을 Playwright로 다시 열지 않습니다.
실제 포인터의 궤적, 프레임, 시간처럼 story로 볼 수 없는 계약만 Playwright로 부품을 엽니다.
그 부품의 이름과 이유는 프로젝트 계약의 예외 목록에 적습니다(`scope-record-boundaries-in-the-project-contract`).

러너가 층을 정하지는 않습니다.
층은 `scope-choose-the-smallest-reliable-boundary`가 정합니다.
이 규칙은 정해진 층의 러너를 하나로 고정합니다.

**Incorrect (접힌 구역 부품의 story가 있는데 같은 열림을 앱을 열어 다시 봅니다):**

<<< ../examples/scope-assign-one-runner-to-each-boundary/01-incorrect.test.ts

**Correct (부품의 열림은 그 부품의 story 하나가 봅니다):**

<<< ../examples/scope-assign-one-runner-to-each-boundary/02-correct.stories.tsx
