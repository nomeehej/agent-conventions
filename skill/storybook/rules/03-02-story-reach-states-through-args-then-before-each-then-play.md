---
title: Reach States Through Args, Then beforeEach, Then play
titleKo: story 상태를 만드는 `args`, `beforeEach`, `play` 선택 순서
impact: HIGH
impactDescription: story가 렌더만으로 재현되고 조작이 필요한 상태만 `play`에 남아 story 테스트가 빠르고 안정됩니다
appliesWhen:
  - story의 상태를 `args`, `beforeEach`, `play`, `loaders`, 네트워크 mock 가운데 무엇으로 만들지 정하거나 바꿀 때
  - 프롭으로 열 수 없는 상태(열린 팝업, 입력 뒤 모습)를 story로 재현할 때
reviewWith: test-assert-the-state-each-play-reaches, testing/data-control-time-randomness-and-environment
tags: story, state, play, before-each
---

## Reach States Through Args, Then beforeEach, Then play

**Impact: HIGH (story가 렌더만으로 재현되고 조작이 필요한 상태만 `play`에 남아 story 테스트가 빠르고 안정됩니다)**

상태는 프롭이면 `args`, 프롭 밖의 시간과 외부 store는 `beforeEach`, 조작 뒤에만 생기면 `play`로 만듭니다.
이 차례로 보아 상태를 만들 수 있는 가장 가벼운 수단을 씁니다.
story는 서버 데이터를 `args`로 넘기고 네트워크 mock을 두지 않습니다.
`ui`, `widget`은 화면이 조회한 서버 데이터를 프롭으로 받기 때문입니다.
프로젝트 계약이 부품의 직접 조회를 정한 프로젝트에서만 그 부품의 story가 프로젝트의 story mock API로 응답을 받습니다.

### 판단 기준

| 만들 상태 | 수단 |
| --- | --- |
| 프롭 값(입력값, 오류 표시, 비활성, 서버 데이터, 빈 배열) | `args`로 넘깁니다 |
| `NiceModal.create`로 만든 모달의 열린 상태 | `args`에 `id`와 `defaultVisible: true`를 둡니다. 단언은 `screen`으로 찾습니다. 본문이 body로 포털되기 때문입니다 |
| 프롭 밖 값(오늘 날짜, 외부 store) | `beforeEach`에서 값을 정하고 외부 store는 `beforeEach`가 돌려주는 정리 함수로 되돌립니다. `loaders`는 쓰지 않습니다. 모듈 대체 등록은 preview의 `sb.mock`이 맡습니다 |
| 클릭, 입력 뒤에만 생기는 상태(열린 달력, 입력 뒤 오류) | `play`로 조작합니다. body로 포털되는 내용은 `canvas`가 아니라 `screen`으로 찾습니다 |
| 쿼리 상태가 만드는 모습(로딩 대체 화면, 요청 실패 화면, 재시도). 부품이 데이터를 프롭으로 받음 | story로 만들지 않습니다. 화면 integration이 맡습니다 |
| 쿼리 상태가 만드는 모습(로딩 대체 화면, 요청 실패 화면, 재시도). 프로젝트 계약에 따라 부품이 직접 조회함 | `beforeEach`에서 story mock API의 응답을 덮어 만듭니다 |

### 부품이 서버를 직접 조회하는 프로젝트

부품이 서버를 직접 조회하는 구조는 프로젝트 계약이 정합니다.
계약에 적을 항목은 `testing/scope-record-boundaries-in-the-project-contract`가 정합니다.
계약이 없으면 `react/ownership-layer-component-boundaries`의 기본을 따릅니다.
부품이 직접 조회하는 프로젝트의 story mock API는 아래 셋을 지킵니다.

| 조건 | 이유 |
| --- | --- |
| 브라우저 테스트와 같은 공유 handler 목록으로 답합니다 | 실행 환경마다 정상 응답이 달라지지 않습니다(`testing/network-share-handlers-across-browser-and-node`) |
| 어느 handler도 답하지 않은 요청은 story 테스트를 실패시킵니다 | 빠진 mock이 숨지 않습니다(`testing/network-detect-unhandled-api-requests`) |
| story가 덮은 handler는 story마다 초기화합니다 | story가 렌더만으로 재현됩니다 |

story는 정상 응답을 적지 않고 공유 handler에 맡깁니다.
대기, 빈 결과, 실패처럼 그 story의 상태만 `beforeEach`에서 덮습니다.
story로 확인한 상태는 화면 integration에서 다시 보지 않습니다.
그 상태가 부품 하나로 닫히기 때문입니다.
층을 나누는 기준은 `testing/scope-assign-a-primary-layer-and-check-wiring`이 정합니다.

### 유의 사항

- `play`가 길면 `step`으로 구간에 이름을 붙일 수 있습니다.
- `mount`는 렌더 전에 준비를 끝내야 하는 부품에만 씁니다. 이때만 첫 매개변수를 구조분해로 받습니다.

참고: [Storybook 문서: screen](https://storybook.js.org/docs/writing-stories/play-function#working-with-the-canvas),
[Storybook 문서: beforeEach](https://storybook.js.org/docs/writing-tests/interaction-testing),
[Storybook 문서: mock 모듈](https://storybook.js.org/docs/writing-stories/mocking-data-and-modules/mocking-modules).

**Incorrect 1 (프롭으로 넣을 수 있는 날짜를 달력 조작으로 채웁니다):**

<<< ../examples/story-reach-states-through-args-then-before-each-then-play/01-incorrect.stories.tsx

**Correct 1 (값이 있는 기본값을 `args`로 만듭니다):**

<<< ../examples/story-reach-states-through-args-then-before-each-then-play/02-correct.stories.tsx

**Incorrect 2 (부품이 프롭으로 받는 서버 데이터를 네트워크 mock으로 넣어 `widget`이 서버를 부르는 모습을 굳힙니다):**

<<< ../examples/story-reach-states-through-args-then-before-each-then-play/03-incorrect.stories.tsx

**Correct 2 (화면이 넘길 서버 데이터를 `args`로 넘깁니다):**

<<< ../examples/story-reach-states-through-args-then-before-each-then-play/04-correct.stories.tsx

**Incorrect 3 (직접 조회하는 부품의 기본 story가 정상 응답 본문을 손으로 적습니다):**

<<< ../examples/story-reach-states-through-args-then-before-each-then-play/05-incorrect.stories.tsx

**Correct 3 (정상 응답은 공유 handler에 맡기고 실패 상태만 `beforeEach`에서 덮습니다):**

<<< ../examples/story-reach-states-through-args-then-before-each-then-play/06-correct.stories.tsx

**Correct (오늘 날짜는 `beforeEach`에서 정하고 열린 달력만 `play`로 열어 `screen`으로 확인합니다):**

<<< ../examples/story-reach-states-through-args-then-before-each-then-play/07-correct.stories.tsx
