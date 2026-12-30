# Testing 컨벤션 Rule Index

- Skill: `testing`
- Routing digest: `sha256:fbbffd51895dbfada651b92535fd2cd2b8f6b7dcc8df3cc9811feeedf5e47fe1`

## Direct Companions

- `css` (`conditional`) · Applies when: 테스트 대상의 스타일시트, 클래스 계약, 토큰을 실제로 변경합니다. · [SKILL.md](../css/SKILL.md) · [RULES_INDEX.md](../css/RULES_INDEX.md)
- `react` (`conditional`) · Applies when: 부품이나 화면 테스트의 React 렌더 구성, 상태, provider를 실제로 변경합니다. · [SKILL.md](../react/SKILL.md) · [RULES_INDEX.md](../react/RULES_INDEX.md)
- `server` (`conditional`) · Applies when: 테스트 대상인 서버의 핸들러, service, 쿼리, 표 정의를 실제로 변경합니다. · [SKILL.md](../server/SKILL.md) · [RULES_INDEX.md](../server/RULES_INDEX.md)
- `typescript` (`required`) · [SKILL.md](../typescript/SKILL.md) · [RULES_INDEX.md](../typescript/RULES_INDEX.md)

## Local Rules

- T01-01 | scope-choose-the-smallest-reliable-boundary | 새 테스트의 실행 환경이나 unit, component, integration, E2E 범위를 정할 때. 제외: 기존 테스트의 기대 문구만 고치는 경우.
- T01-02 | scope-assign-a-primary-layer-and-check-wiring | 같은 기능의 unit, component, integration, E2E 테스트 책임을 나누거나 중복을 정리할 때.
- T01-03 | scope-place-tests-by-owner-and-separate-runner-globs | 테스트 파일, fixture의 위치나 이름을 정하거나 러너의 수집 패턴, project, 스크립트를 바꿀 때.
- T01-04 | scope-separate-test-level-from-suite-purpose | smoke, sanity, regression의 선정 기준, 태그, 실행 명령을 정하거나 바꿀 때.
- T01-05 | scope-assign-one-runner-to-each-boundary | 정해진 층의 테스트를 어느 러너로 쓸지 정하거나 같은 대상을 두 러너가 테스트할 때. 한 층을 흉내 낸 DOM과 실제 브라우저로 나눌 때. 부품을 Playwright로 열 때.
- T01-06 | scope-record-boundaries-in-the-project-contract | 프로젝트 문서에 테스트 층, 러너, 명령, mock 경계, 예외를 적거나 바꿀 때. 테스트 층을 새로 두거나 없앨 때.
- T01-07 | scope-state-why-a-case-needs-a-browser | 흉내 낸 DOM도 쓰는 프로젝트에서 브라우저 사례를 추가하거나 옮길 때. 브라우저 사례의 까닭 목록이나 표시를 정할 때. 제외: 같은 경계의 러너가 브라우저 하나뿐인 경우.
- T02-01 | case-describe-one-observable-behavior | 테스트 제목, 본문 단계, describe, step을 추가하거나 시나리오를 나눌 때. Given, When, Then의 문장이나 순서를 바꿀 때.
- T02-02 | case-cover-relevant-states-and-boundaries | 새 기능의 테스트 사례를 선택하거나 입력 범위, 비동기 상태, 오류 처리를 변경할 때.
- T02-03 | case-derive-expectations-from-independent-contracts | 기대값을 추가, 변경하거나 테스트 안에서 기대 결과를 계산할 때.
- T02-04 | case-count-cases-by-rule-and-skip-useless-ones | 테스트 사례를 더하거나 줄일 때. 사례를 얼마나 쓸지 정할 때. 되풀이하는 사례를 정리할 때. 제외: 기존 사례의 제목, 단언, 입력값만 고치는 경우.
- T02-05 | case-keep-cases-that-need-what-the-layer-starts | 부품, 화면, 앱과 DB, 프로세스, 브라우저를 시작하는 테스트에 사례를 더하거나 줄일 때. 기존 사례를 다른 층으로 옮길 때. 제외: 기존 사례의 제목, 단언, 입력값만 고치는 경우.
- T02-06 | case-judge-existing-cases-with-evidence | 기존 사례를 지우거나 합치거나 더 가벼운 층으로 옮길 때. 겹치는 사례나 기한이 지난 사례를 정리할 때.
- T02-07 | case-provide-stage-functions-for-each-runner | Given, When, Then을 내보내는 지원 파일을 만들거나 고칠 때. Vitest나 Playwright를 처음 두거나 주 버전을 올릴 때. 제외: 이미 있는 함수를 테스트에서 부르기만 하는 경우.
- T03-01 | data-build-small-valid-typed-fixtures | 테스트 데이터, 응답 생성기, 데이터 타입과 덮어쓰기 값을 추가하거나 바꿀 때.
- T03-02 | data-control-time-randomness-and-environment | 테스트가 현재 시각, 타이머, 난수를 쓰는 코드를 추가하거나 바꿀 때. 러너의 타임존, 로케일, 뷰포트 설정을 바꿀 때. 제외: 날짜 리터럴만 함수 인자로 넘기는 경우. 제외: 시각 비교의 렌더 환경이나 화면 상태의 대기만 바꾸는 경우.
- T03-03 | data-isolate-and-restore-test-state | 공유 context, 저장소, 캐시, mock, 타이머, 구독의 생성이나 초기화, 종료를 바꿀 때. 테스트 파일 사이의 격리를 끄거나 켤 때.
- T04-01 | vitest-assert-values-errors-and-async-completion | Vitest 단언, 예외 검사, Promise 반환이나 비동기 테스트 본문을 추가, 변경할 때.
- T04-02 | vitest-mock-dependencies-without-replacing-the-subject | Vitest의 모듈 mock, spy, 의존성 주입을 추가하거나 mock 범위를 바꿀 때. 제외: 네트워크 응답을 MSW handler나 page.route로 바꾸는 경우. | reviewWith: network-override-transport-and-keep-owned-logic-real
- T04-03 | vitest-assert-only-what-a-simulated-dom-computes | happy-dom이나 jsdom에서 실행하는 부품, 화면 테스트의 단언을 추가하거나 바꿀 때. 브라우저에서 실행하던 사례를 흉내 낸 DOM으로 옮길 때.
- T05-01 | playwright-use-semantic-and-scoped-locators | Playwright의 요소 탐색, 필터, 클릭 대상 locator를 추가하거나 바꿀 때.
- T05-02 | playwright-wait-for-state-and-register-events-before-actions | 브라우저 테스트의 대기, 상태 단언, 요청, 다운로드, 팝업 이벤트 검사를 바꿀 때.
- T05-03 | playwright-share-fixtures-and-page-objects-at-real-boundaries | Playwright fixture, page object, 지원 파일의 함수를 만들거나 공유 범위를 바꿀 때.
- T05-04 | playwright-prepare-state-and-exercise-the-target-journey | 브라우저 테스트의 초기 URL, 인증 준비, 이동 경로, 업로드나 다운로드 여정을 바꿀 때.
- T05-05 | playwright-keep-one-subject-per-spec-file-and-group-by-setup | spec 파일을 추가하거나 나누거나 합칠 때. 사례를 \`test.describe\`로 묶거나 그 묶음을 바꿀 때.
- T05-06 | playwright-keep-one-subject-per-support-file | \`test/\_fixture/\`에 파일을 추가하거나 나누거나 합칠 때. 여러 spec이 함께 쓰는 locator, 화면 조작, 준비 코드의 형태를 정할 때.
- T06-01 | network-override-transport-and-keep-owned-logic-real | 화면이나 부품 테스트의 API mock, 응답 덮어쓰기, 요청 본문 단언을 추가하거나 바꿀 때. 화면 테스트가 쓰는 공유 handler의 응답을 바꿀 때.
- T06-02 | network-detect-unhandled-api-requests | mock 서버의 미처리 요청 정책, route fallback, handler 우선순위를 추가하거나 바꿀 때.
- T06-03 | network-state-real-and-mocked-system-boundaries | 테스트의 실제 서버와 mock 경계를 정하거나 E2E, 인증, 저장 검증 범위를 설명할 때.
- T06-04 | network-compose-generated-contracts-through-owned-builders | API 생성기의 DTO, faker, MSW 산출물을 연결하거나 그 위의 도메인 builder를 조립할 때.
- T06-05 | network-share-handlers-across-browser-and-node | MSW worker나 page.route의 getResponse 연결, 덮어쓰기 fixture의 handler 공유와 우선순위를 만들거나 바꿀 때. Playwright project의 \`baseURL\`이나 service worker 차단을 바꿀 때.
- T07-01 | baseline-keep-snapshots-stable-small-and-reviewed | JSON 골든, snapshot, serializer, 기준값 갱신을 추가하거나 바꿀 때.
- T07-02 | baseline-align-visual-environment-and-matcher-options | 이미지 기준값, 캡처 대상, 렌더 안정화, 비교 허용치나 matcher 설정을 바꿀 때.
- T08-01 | verification-prove-regressions-detect-the-original-failure | 버그 재현 테스트를 추가하거나 기존 실패 테스트와 기준값을 수정할 때.
- T08-02 | verification-report-failures-flakes-and-executed-scope | 테스트를 실행하고 그 결과를 보고할 때. 실패한 테스트를 고치거나 지울 때. 결과서, 커버리지, skip, 조건부 실행, retry, CI 종료 코드를 추가하거나 바꿀 때.
- T09-01 | component-assert-the-state-each-action-reaches | 부품 테스트에 클릭, 입력을 추가하거나 그 뒤의 단언을 바꿀 때. 제외: 조작 없이 렌더만 하는 사례의 프롭만 바꾸는 경우.
- T09-02 | component-fail-on-accessibility-violations | 부품 테스트 파일을 새로 쓰거나 부품 테스트의 접근성 검사를 바꿀 때. 접근성 위반의 예외를 두거나 위반의 처리 등급을 바꿀 때.
- T09-03 | component-render-and-act-with-testing-library | 부품 테스트를 새로 쓰거나 부품 테스트의 setup을 바꿀 때. 부품 테스트에서 hover, 끌기, Tab 순서를 확인할 때.
- T10-01 | server-call-the-app-in-process | HTTP 엔드포인트 테스트에서 앱을 올리거나 요청을 보내는 방법을 정하거나 바꿀 때.
- T10-02 | server-run-the-owned-database-for-real | 서버 테스트의 DB 준비, migration, 초기화를 추가하거나 바꿀 때. 서버 테스트에서 DB 조회 함수나 외부 서비스를 대체할 때. | reviewWith: data-isolate-and-restore-test-state, vitest-mock-dependencies-without-replacing-the-subject
- T10-03 | server-follow-handler-branches | HTTP 엔드포인트의 테스트 사례를 정하거나 더하거나 줄일 때.
- T10-04 | server-check-response-state-and-outgoing-calls | HTTP 엔드포인트 테스트의 단언을 추가하거나 바꿀 때. 서버 테스트의 준비 요청을 추가하거나 바꿀 때.
- T10-05 | server-guard-response-contracts-with-schemas | HTTP 엔드포인트 테스트에서 응답 본문을 읽거나 비교할 때. API 명세의 생성이나 커밋 확인을 추가하거나 바꿀 때.