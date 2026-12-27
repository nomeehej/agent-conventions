---
title: Isolate and Restore Test State
titleKo: 테스트별 상태 격리와 mock 복구, 자원 종료
impact: HIGH
impactDescription: 단독 실행과 전체 실행에서 같은 결과를 얻고 상태 누수를 막습니다
appliesWhen:
  - 공유 context, 저장소, 캐시, mock, 타이머, 구독의 생성이나 초기화, 종료를 바꿀 때
  - 테스트 파일 사이의 격리를 끄거나 켤 때
tags: testing, data
---

## Isolate and Restore Test State

**Impact: HIGH (단독 실행과 전체 실행에서 같은 결과를 얻고 상태 누수를 막습니다)**

각 테스트는 앞 테스트의 상태 없이 필요한 사전조건을 만들고 자신이 만든 자원을 종료합니다.

### mock 복구

mock은 바꾼 상태에 맞게 복구합니다.
호출 기록 초기화, 구현 초기화, spy 복구는 서로 다른 동작이기 때문입니다.

```mermaid
flowchart LR
	q1{"spyOn으로 원본을<br>감쌌는가?"} -- 예 --> r1("spy 복구")
	q1 -- 아니요 --> q2{"구현을<br>바꿨는가?"} -- 예 --> r2("구현 초기화")
	q2 -- 아니요 --> r3("호출 기록 초기화")
```

Vitest 설정의 `restoreMocks`가 이미 spy를 복구하면 `afterEach`를 더하지 않습니다.

### 브라우저 자원과 저장소

브라우저 context, 쿠키와 저장소, 요청 handler, provider의 캐시와 store가 각각 어디서 정리되는지 확인합니다.
러너가 제공하는 정리를 먼저 확인하고 필요한 부분만 추가합니다.
세션이 없는 사례는 `context`를 직접 열지 않고 `storageState`를 비워 만듭니다.
Playwright의 `context` fixture는 실패해도 닫히기 때문입니다.
직접 연 context와 서버는 실패하더라도 `finally`나 fixture 종료 구간에서 닫습니다.

context 재사용은 격리가 확인된 프로젝트의 최적화로 선택합니다.
단독 실행, 순서 변화, 필요한 병렬 실행에서 결과가 같은지 확인합니다.

### 파일 사이의 격리

Vitest는 기본으로 테스트 파일마다 새 환경을 만듭니다.
격리를 끄면 환경을 만드는 시간이 줄지만 같은 워커에서 실행한 파일이 모듈 변수와 전역을 함께 씁니다.
격리를 끄는지는 프로젝트 계약이 정합니다(`scope-record-boundaries-in-the-project-contract`).
끄려면 아래 조건을 모두 만족해야 합니다.

| 조건 | 내용 |
| --- | --- |
| 사례마다 복구 | setup 파일이나 fixture가 모듈 변수, 전역, 저장소, DOM, DB를 되돌립니다. `restoreMocks`는 spy만 되돌립니다 |
| 순서를 섞은 실행 | 전체 테스트를 섞은 순서로 여러 번 실행해 모두 통과합니다. Vitest는 `--sequence.shuffle`로 순서를 섞습니다 |
| 되돌리지 못하는 파일 | 그 파일만 격리를 켠 project에 둡니다 |

한 번 통과한 실행은 근거가 아닙니다.
새는 상태는 일부 순서에서만 실패로 드러나기 때문입니다.
실패하면 출력된 seed를 `--sequence.seed`에 넘겨 같은 순서로 다시 실행합니다.

참고: [Playwright 문서: 브라우저 context로 테스트 격리](https://playwright.dev/docs/browser-contexts),
[Vitest 문서: mockClear, mockReset, mockRestore](https://vitest.dev/api/mock),
[Vitest 문서: restoreMocks 설정](https://vitest.dev/config/restoremocks),
[Vitest 문서: 파일 격리와 project별 설정](https://vitest.dev/guide/improving-performance#test-isolation),
[Vitest 문서: 실행 순서 섞기](https://vitest.dev/config/sequence).

**Incorrect 1 (복구하지 않은 spy가 다음 테스트로 남습니다):**

<<< ../examples/data-isolate-and-restore-test-state/01-incorrect.test.ts

**Correct 1 (`afterEach`에서 spy를 복구합니다):**

<<< ../examples/data-isolate-and-restore-test-state/02-correct.test.ts

**Incorrect 2 (실패 경로에서 직접 연 context가 닫히지 않습니다):**

<<< ../examples/data-isolate-and-restore-test-state/03-incorrect.test.ts

**Correct 2 (러너가 닫는 context를 쓰고 `storageState`로 세션을 비웁니다):**

<<< ../examples/data-isolate-and-restore-test-state/04-correct.test.ts

**Incorrect 3 (상태를 되돌리는 장치 없이 모든 파일의 격리를 끕니다):**

<<< ../examples/data-isolate-and-restore-test-state/05-incorrect.config.ts

**Correct 3 (setup 파일이 상태를 되돌리고 되돌리지 못하는 파일만 격리한 project에 둡니다):**

<<< ../examples/data-isolate-and-restore-test-state/06-correct.config.ts

**Correct (두 사용자가 함께 필요해 직접 연 context를 성공과 실패 모두에서 닫습니다):**

<<< ../examples/data-isolate-and-restore-test-state/07-correct.test.ts
