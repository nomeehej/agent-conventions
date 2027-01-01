---
layer: full
readWhen: 프로젝트 계약을 적을 때
---

# 프로젝트 계약의 테스트 층별 실행 방법과 없는 층 기록

프로젝트 문서에 층마다의 파일, 환경, 러너, 명령, mock 경계를 적고, 두지 않는 층은 보증하지 않는 것과 함께 밝힙니다.

| 항목 | 내용 |
| --- | --- |
| 층마다 | 파일 이름, 실행 환경(Node, 흉내 낸 DOM, 실제 브라우저), 러너와 project, 실행 명령 |
| mock 모드의 앱을 띄우는 방법 | 빌드와 서버 명령, service worker를 막는 project(6.5) |
| 진짜와 대체의 경계 | 층마다 실제로 실행하는 것과 mock이 응답하는 것(6.3) |
| 부품의 직접 조회 | 부품이 서버를 직접 조회하는지, 조회한다면 부품 테스트가 쓰는 mock API |
| 브라우저 사례의 까닭 | 같은 경계를 브라우저 없는 환경에서도 테스트하면 까닭의 목록과 표시 이름, 표시가 빠진 사례를 막는 검사(1.7) |
| 예외 목록 | Playwright로 여는 부품의 이름과 이유(1.5), 일부 테스트만 DB 서버를 띄우면 그 테스트의 이름과 이유(10.2) |
| 파일 사이의 격리 | 격리를 끈 project가 있으면 그 이름, 따로 격리한 파일과 이유, 순서를 섞은 실행의 횟수(3.3) |
| 기존 사례의 정리 | 끝난 migration과 없앤 기능의 사례를 두는 기한, 사례 대조표와 함께 쓰는 증거 목록의 자리(2.6) |
| 없는 층 | 없는 층과, 그래서 테스트가 보증하지 않는 것 |
| 시각 비교 | 시각 비교를 두는지, 둔다면 어느 층 하나에 두는지(7.2) |

1.3대로 폴더 번호, 케이스 ID, 별칭,
실제 폴더 이름은 프로젝트 문서가 정합니다.
이 규칙은 그 문서에서 빠지면 안 되는 항목을 정합니다.

**Incorrect 1 (층의 이름만 적고 무엇이 실행되는지와 없는 층을 적지 않습니다):**

```text
## 테스트

- unit, integration, E2E를 작성합니다.
- `npm test`로 실행합니다.
```

**Correct 1 (층마다 파일, 러너, 명령, 대체한 경계를 적고 없는 층을 밝힙니다):**

```text
## 테스트 층

| 층 | 파일 | 러너와 명령 | 실제로 실행하는 것 |
| --- | --- | --- | --- |
| unit | `src/**/*.test.ts` | Vitest, `npm run test:unit` | 대상 함수 |
| component | `<부품>.browser.test.tsx` | Vitest `browser`, `npm run test:component` | 부품과 스타일. 서버 데이터는 프롭스 |
| integration | `test/<화면>/<화면>-<주제>.integration.spec.ts` | Playwright `integration`, `npm run test:integration` | mock 모드의 앱에서 연 화면 하나. API 응답은 mock |
| 앱 E2E | `test/<화면>/<화면>-<주제>.e2e.spec.ts` | Playwright `e2e`, `npm run test:e2e` | 앱, 라우터, 세션 전달. API 응답은 mock |

- 실제 시스템 E2E는 없습니다. 실제 서버의 인증과 저장은 테스트가 보증하지 않습니다.
- Playwright로 여는 부품은 없습니다.
- 시각 비교는 두지 않습니다.
```

**Correct (부품과 화면을 흉내 낸 DOM과 브라우저로 나눈 프로젝트는 환경과 까닭의 표시도 적습니다):**

```text
## 테스트 층

| 층 | 환경 | 파일 | 러너와 명령 | 실제로 실행하는 것 |
| --- | --- | --- | --- | --- |
| unit | Node | `src/**/*.test.ts` | Vitest `unit`, `npm run test:unit` | 대상 함수 |
| component | 흉내 낸 DOM | `<부품>.test.tsx` | Vitest `dom`, `npm run test:dom` | 부품. CSS는 읽지 않음. API 응답은 mock |
| component | 실제 브라우저 | `<부품>.browser.test.tsx` | Vitest `browser`, `npm run test:browser` | 부품과 스타일. API 응답은 mock |
| integration | 흉내 낸 DOM | `test/<화면>/<화면>-<주제>.screen.test.ts` | Vitest `screen`, `npm run test:screen` | 화면, provider, 라우터. API 응답은 mock |
| integration | 실제 브라우저 | `test/<화면>/<화면>-<주제>.integration.spec.ts` | Playwright `integration`, `npm run test:integration` | mock 모드의 앱에서 연 화면 하나. API 응답은 mock |
| 앱 E2E | 실제 브라우저 | `test/<화면>/<화면>-<주제>.e2e.spec.ts` | Playwright `e2e`, `npm run test:e2e` | 앱, 라우터, 세션 전달. API 응답은 mock |

브라우저 사례의 까닭: `@layout`은 크기와 넘침, `@pointer`는 hover와 끌기, `@focus`는 Tab 순서, `@entry`는 화면의 대표 진입입니다.
표시가 없는 브라우저 사례는 `npm run test:tags`가 실패로 알립니다.

- 실제 시스템 E2E는 없습니다. 실제 서버의 인증과 저장은 테스트가 보증하지 않습니다.
- Playwright로 여는 부품은 없습니다.
- 시각 비교는 두지 않습니다.
```
