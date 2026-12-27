---
title: Assign One Runner to Each Boundary
titleKo: 테스트 계약별 러너 하나 배정
impact: HIGH
impactDescription: 같은 계약을 어느 러너로 쓸지 선택하는 일과 두 러너에 겹쳐 쓰는 일을 없앱니다
appliesWhen:
  - 정해진 층의 테스트를 어느 러너로 쓸지 정하거나 같은 대상을 두 러너가 테스트할 때
  - 한 층을 흉내 낸 DOM과 실제 브라우저로 나눌 때
  - 부품을 Playwright로 열 때
tags: testing, scope, runner
---

## Assign One Runner to Each Boundary

**Impact: HIGH (같은 계약을 어느 러너로 쓸지 선택하는 일과 두 러너에 겹쳐 쓰는 일을 없앱니다)**

계약 하나는 러너 하나가 맡습니다.
같은 층의 같은 계약을 두 러너로 테스트하지 않습니다.
러너가 층을 정하지는 않습니다.
이 규칙은 정해진 층에서 계약마다 러너를 하나로 고정합니다.

### 기본 러너

아래 표는 기본값입니다.
프로젝트 계약이 층마다의 실행 환경과 러너를 정했으면 그 계약을 따릅니다.
이미 다른 도구로 부품을 테스트하는 프로젝트는 그 도구를 계약에 적고 계속 씁니다.

| 대상 | 층 | 러너 |
| --- | --- | --- |
| 함수와 모듈 | unit | Vitest |
| 부품 하나 | component | 실제 브라우저에서 실행하는 Vitest와 Testing Library |
| 화면 하나 | integration | Playwright |
| 앱 | 앱 E2E | Playwright |
| UI가 없는 코드 | unit, integration, E2E | Vitest |

부품의 러너가 실제 브라우저에서 실행되므로 부품을 Playwright로 다시 열지 않습니다.
실제 포인터의 궤적, 프레임, 시간처럼 부품의 러너로 볼 수 없는 계약만 Playwright로 부품을 엽니다.
그 부품의 이름과 이유는 프로젝트 계약의 예외 목록에 적습니다.

### 한 층의 두 환경

프로젝트 계약은 한 층을 흉내 낸 DOM과 실제 브라우저로 나눌 수 있습니다.
이때는 대상이 아니라 단언이 읽는 결과로 나눕니다.

| 단언이 읽는 결과 | 맡는 환경 |
| --- | --- |
| 흉내 낸 DOM이 계산하는 결과 | 흉내 낸 DOM. 브라우저에서 다시 단언하지 않습니다. 이동과 앱의 연결을 확인하는 대표 사례는 글로 결과를 확인해도 됩니다 |
| 흉내 낸 DOM이 계산하지 못하는 결과(`vitest-assert-only-what-a-simulated-dom-computes`) | 실제 브라우저. 사례마다 까닭을 남깁니다(`scope-state-why-a-case-needs-a-browser`) |

같은 부품이 두 환경의 파일에 나와도 단언하는 계약이 다르면 겹친 테스트가 아닙니다.

### 관련 규칙

- `scope-choose-the-smallest-reliable-boundary`: 테스트의 층
- `component-render-and-act-with-testing-library`: 부품을 렌더하고 조작하는 도구
- `scope-record-boundaries-in-the-project-contract`: 프로젝트 계약에 적을 항목과 예외 목록

**Incorrect (접힌 구역 부품의 테스트가 있는데 같은 열림을 앱을 열어 다시 봅니다):**

<<< ../examples/scope-assign-one-runner-to-each-boundary/01-incorrect.test.ts

**Correct (부품의 열림은 그 부품의 사례 하나가 봅니다):**

<<< ../examples/scope-assign-one-runner-to-each-boundary/02-correct.test.tsx
