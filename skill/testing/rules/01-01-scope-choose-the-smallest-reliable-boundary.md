---
title: Choose the Smallest Reliable Test Boundary
titleKo: 계약이 실행되는 가장 작은 테스트 층 선택
impact: HIGH
impactDescription: 검증에 필요한 실제 경계를 유지하면서 실행 비용과 실패 원인을 줄입니다
appliesWhen:
  - 새 테스트의 실행 환경이나 unit, component, integration, E2E 범위를 정할 때
  - 제외: 기존 테스트의 기대 문구만 고치는 경우
tags: testing, scope
---

## Choose the Smallest Reliable Test Boundary

**Impact: HIGH (검증에 필요한 실제 경계를 유지하면서 실행 비용과 실패 원인을 줄입니다)**

테스트의 층은 사례가 시작하는 것으로 나눕니다.
검증할 계약을 먼저 적고 그 계약이 실제로 실행되는 가장 작은 층을 선택합니다.
러너 이름이나 화면 수로 층을 정하지 않습니다.
타입이나 린터가 막는 규칙은 테스트로 쓰지 않습니다.

### 판단 기준

```mermaid
flowchart LR
	q1{"실제 함수에<br>인자를 넘기면<br>확인되는가?"} -- 예 --> r1("unit")
	q1 -- 아니요 --> q2{"부품 하나를<br>렌더하면<br>확인되는가?"} -- 예 --> r2("component")
	q2 -- 아니요 --> q3{"화면이나 모듈<br>하나를 실제 연결과<br>함께 올리면<br>그 안에서 끝나는가?"} -- 예 --> r3("integration")
	q3 -- 아니요 --> q4{"서버 인증이나<br>저장까지<br>주장하는가?"} -- 아니요 --> r4("E2E")
	q4 -- 예 --> r5("실제 시스템<br>E2E")
```

| 사례가 시작하는 것 | 층 | 작성 기준 |
| --- | --- | --- |
| 없음 | unit | 계산, 변환, 정렬, 입력 판정을 실제 함수에 인자로 전달합니다. 화면에 그리지 않습니다 |
| 부품 하나 | component | 부품 하나를 렌더해 프롭스에 따른 모양, 입력, 상호작용, 접근성을 봅니다. 프로젝트 계약이 부품의 직접 조회를 정했다면 그 부품이 읽는 응답에 따른 상태도 봅니다 |
| 화면 하나와 provider, 라우터 | integration | 응답, 프롭스, URL 상태에 따른 구역의 연결을 봅니다 |
| 프로세스 안의 앱, DB, 임시 폴더 | integration | 앱 조립, 미들웨어, 쿼리, 저장 결과를 봅니다 |
| 실제 프로세스 | E2E | 종료 코드, 출력, 신호 처리, 디스크에 남은 파일, 포트와 전송을 봅니다 |
| 브라우저의 앱 | 앱 E2E | 앱 진입, 라우팅, 세션 전달, 파일 처리의 실제 여정을 통과합니다. 화면 하나 안에서 끝나는 계약은 integration으로 둡니다 |
| 브라우저의 앱과 실제 서버 | 실제 시스템 E2E | 서버 인증, 저장까지 주장할 때 해당 서버와 저장 경계를 포함합니다. 선택 층입니다(`network-state-real-and-mocked-system-boundaries`) |

작은 층부터 묻고 처음 '예'가 나온 층에 둡니다.
큰 층부터 물으면 큰 층에 사례가 모입니다.
앱을 열면 다 보인다는 이유로 큰 층을 선택하기 때문입니다.
층마다 남기는 사례는 `case-keep-cases-that-need-what-the-layer-starts`가 정합니다.

### 실행 환경

층과 실행 환경은 따로 정합니다.
층은 사례가 시작하는 것으로, 실행 환경은 계약이 읽는 내용으로 정합니다.

| 계약이 읽는 내용 | 실행 환경 |
| --- | --- |
| 함수의 결과값 | Node |
| 글, 역할, 폼의 값, 클릭과 키의 처리, 응답에 따른 상태 | 흉내 낸 DOM(happy-dom, jsdom)이나 실제 브라우저. 프로젝트 계약이 하나로 정합니다 |
| 레이아웃, 측정, 스크롤, canvas처럼 브라우저가 계산하는 결과 | 실제 브라우저 |

실제 브라우저가 필요하다는 이유로 층을 올리지 않습니다.
부품 하나의 브라우저 동작은 component에서 봅니다.

### 화면 integration과 앱 E2E

브라우저의 앱을 시작하는 사례는 검증 대상으로 다시 나눕니다.
화면이 열려 있는 상태가 준비이고 계약이 그 화면 안에서 끝나면 integration입니다.
화면에 도착하는 일, 화면 사이의 이동, 세션 전달, 파일 처리가 검증 대상이면 앱 E2E입니다.

화면 integration은 화면 하나를 실제 provider, 라우터와 함께 시작합니다.
시작하는 방법은 프로젝트 계약이 정합니다.
계약에 없으면 mock 모드의 앱을 엽니다.

| 방법 | 응답 |
| --- | --- |
| mock 모드의 앱을 브라우저로 엽니다 | service worker를 막고 테스트의 mock API가 공유 handler 목록으로 정합니다 |
| 화면을 흉내 낸 DOM에 렌더합니다 | Node의 mock 서버가 같은 공유 handler 목록으로 정합니다 |

두 방법을 함께 쓰는 프로젝트는 브라우저가 필요한 사례만 앱을 열어 확인합니다(`scope-state-why-a-case-needs-a-browser`).
부품을 따로 mount하는 테스트 전용 페이지(gallery)는 두지 않습니다.
구역의 상태는 응답과 주소로 만들고 화면에 보이는 결과로 확인합니다.

### 층별 분담

| 검증할 내용 | 층 |
| --- | --- |
| 함수의 입력 조합 | unit |
| 부품 하나의 상태와 조작 | component |
| 구역의 로딩, 빈 값, 실패와 조작 | integration. 프로젝트 계약이 부품의 직접 조회를 정했다면 그 부품 하나로 닫히는 로딩, 빈 값, 실패는 component에 둡니다. 이때 integration은 여러 구역에 걸친 내용만 봅니다 |
| 대표 여정과 연결이 끊겼을 때 실패할 사례 | 앱 E2E |

단순 래퍼나 서드파티 자체의 동작을 반복하는 테스트는 추가하지 않습니다.

### UI가 없는 코드

UI가 없는 코드도 같은 질문으로 나눕니다.
실제 프로세스를 띄운 테스트는 출력이 명령과 이어졌는지를 대표 사례로 확인합니다.
인자의 판정과 출력할 글의 조립은 그 함수의 unit 테스트로 봅니다.

### 관련 규칙

- `scope-assign-one-runner-to-each-boundary`: 층마다의 기본 러너
- `vitest-assert-only-what-a-simulated-dom-computes`: 흉내 낸 DOM이 계산하지 못하는 결과
- `network-share-handlers-across-browser-and-node`: 공유 handler 목록을 함께 쓰는 방법
- `network-state-real-and-mocked-system-boundaries`: mock 서버를 쓰는 앱 E2E가 증명하는 범위

참고: [Ham Vocke: 실용적인 테스트 피라미드](https://martinfowler.com/articles/practical-test-pyramid.html),
[Kent C. Dodds: 테스트 층별 비용과 신뢰](https://kentcdodds.com/blog/write-tests),
[Vitest 문서: 브라우저 모드를 쓰는 이유](https://vitest.dev/guide/browser/why).

**Incorrect 1 (브라우저 전체에서 숫자 포맷만 확인합니다):**

<<< ../examples/scope-choose-the-smallest-reliable-boundary/01-incorrect.test.ts

**Correct 1 (실제 포맷 함수만 실행합니다):**

<<< ../examples/scope-choose-the-smallest-reliable-boundary/02-correct.test.ts
